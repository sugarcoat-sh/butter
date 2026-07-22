import { createApp, defineComponent, h, nextTick } from "vue";
import {
  createMemoryHistory,
  createRouter,
  type RouteRecordRaw,
} from "vue-router";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { createNativeRouter } from "../runtime";
import NativeRouterView from "./NativeRouterView.vue";
import NativeSheet from "./NativeSheet.vue";
import {
  adjacentSheetBreakpoint,
  nearestSheetBreakpoint,
  normalizeSheetBreakpoints,
} from "./sheet";

const mountedApps: ReturnType<typeof createApp>[] = [];

beforeEach(() => {
  vi.spyOn(window, "matchMedia").mockReturnValue({
    matches: true,
  } as MediaQueryList);
});

afterEach(() => {
  for (const app of mountedApps.splice(0)) app.unmount();
  document.body.replaceChildren();
  vi.restoreAllMocks();
});

async function flushVue() {
  await Promise.resolve();
  await nextTick();
  await Promise.resolve();
  await nextTick();
}

describe("sheet breakpoints", () => {
  it("normalizes, finds, and moves between fractional breakpoints", () => {
    expect(normalizeSheetBreakpoints([1, 0.5, 0.5, -1, 1.2, 0.25])).toEqual([
      0.25, 0.5, 1,
    ]);
    expect(nearestSheetBreakpoint([0.25, 0.5, 1], 0.62)).toBe(0.5);
    expect(adjacentSheetBreakpoint([0.25, 0.5, 1], 0.5, "up")).toBe(1);
    expect(adjacentSheetBreakpoint([0.25, 0.5, 1], 0.5, "down")).toBe(0.25);
  });
});

describe("NativeSheet", () => {
  it("retains a visible inert underlay and exposes keyboard snap points", async () => {
    const BasePage = defineComponent({
      name: "BasePage",
      setup: () => () => h("main", { "data-testid": "base" }, "Base"),
    });
    const SheetPage = defineComponent({
      name: "SheetPage",
      setup: () => () =>
        h(
          NativeSheet,
          { breakpoints: [0.5, 1], initialBreakpoint: 0.5 },
          { default: () => h("p", "Sheet content") },
        ),
    });
    const routes: RouteRecordRaw[] = [
      { path: "/", component: BasePage },
      {
        path: "/sheet",
        component: SheetPage,
        meta: { native: { presentation: "sheet", parent: "/" } },
      },
    ];
    const router = createRouter({ history: createMemoryHistory(), routes });
    await router.push("/");
    await router.isReady();
    const native = createNativeRouter({ router });
    const Root = defineComponent({
      setup: () => () => h(NativeRouterView),
    });
    const app = createApp(Root);
    app.use(router);
    app.use(native);
    const container = document.createElement("div");
    document.body.append(container);
    app.mount(container);
    mountedApps.push(app);
    await flushVue();

    expect(await native.present("/sheet", "sheet")).toBe(true);
    await flushVue();

    const active = container.querySelector('[data-native-role="active"]');
    const underlay = container.querySelector('[data-native-role="underlay"]');
    const surface = container.querySelector<HTMLElement>("[data-native-sheet]");
    const handle = container.querySelector<HTMLElement>(".nvr-sheet__handle");
    const root = container.querySelector<HTMLElement>(".nvr-sheet");
    const body = container.querySelector<HTMLElement>(".nvr-sheet__body");
    expect(active?.getAttribute("data-native-view-presentation")).toBe("sheet");
    expect(active?.hasAttribute("data-native-sheet-surface")).toBe(true);
    expect(underlay?.hasAttribute("inert")).toBe(true);
    expect(underlay?.getAttribute("aria-hidden")).toBe("true");
    expect(surface?.dataset.nativeSheetMode).toBe("breakpoints");
    expect(surface?.dataset.nativeSheetBreakpoint).toBe("0.5");

    handle?.dispatchEvent(
      new KeyboardEvent("keydown", { key: "ArrowUp", bubbles: true }),
    );
    await flushVue();
    expect(surface?.dataset.nativeSheetBreakpoint).toBe("1");

    if (!root || !body) throw new Error("Sheet body did not render");
    Object.defineProperty(root, "clientHeight", {
      configurable: true,
      value: 1_000,
    });
    Object.defineProperties(body, {
      clientHeight: { configurable: true, value: 300 },
      scrollHeight: { configurable: true, value: 600 },
    });
    handle?.dispatchEvent(
      new KeyboardEvent("keydown", { key: "ArrowDown", bubbles: true }),
    );
    await flushVue();
    expect(surface?.dataset.nativeSheetBreakpoint).toBe("0.5");

    const dispatchContentPointer = (
      type: "pointerdown" | "pointermove" | "pointerup",
      pointerId: number,
      clientY: number,
    ) =>
      body.dispatchEvent(
        new PointerEvent(type, {
          bubbles: true,
          button: 0,
          clientX: 20,
          clientY,
          isPrimary: true,
          pointerId,
          pointerType: "mouse",
        }),
      );

    // Once content wins a gesture, reaching an edge later must not reinterpret
    // all of the gesture's accumulated distance as sheet movement.
    body.scrollTop = 100;
    dispatchContentPointer("pointerdown", 2, 220);
    dispatchContentPointer("pointermove", 2, 170);
    body.scrollTop = 300;
    dispatchContentPointer("pointermove", 2, 120);
    dispatchContentPointer("pointerup", 2, 120);
    await flushVue();
    expect(surface?.dataset.nativeSheetBreakpoint).toBe("0.5");

    // Reversing a content-owned gesture at the other boundary keeps content
    // ownership until release instead of moving both systems.
    body.scrollTop = 100;
    dispatchContentPointer("pointerdown", 3, 180);
    dispatchContentPointer("pointermove", 3, 120);
    body.scrollTop = 0;
    dispatchContentPointer("pointermove", 3, 260);
    dispatchContentPointer("pointerup", 3, 260);
    await flushVue();
    expect(surface?.dataset.nativeSheetBreakpoint).toBe("0.5");

    body.scrollTop = 300;
    dispatchContentPointer("pointerdown", 4, 220);
    dispatchContentPointer("pointermove", 4, 120);
    dispatchContentPointer("pointerup", 4, 120);
    await flushVue();
    expect(surface?.dataset.nativeSheetBreakpoint).toBe("1");

    body.scrollTop = 0;
    dispatchContentPointer("pointerdown", 5, 120);
    dispatchContentPointer("pointermove", 5, 220);
    dispatchContentPointer("pointerup", 5, 220);
    await flushVue();
    expect(surface?.dataset.nativeSheetBreakpoint).toBe("0.5");

    expect(await native.dismiss()).toBe(true);
    await flushVue();
    expect(router.currentRoute.value.path).toBe("/");
  });
});
