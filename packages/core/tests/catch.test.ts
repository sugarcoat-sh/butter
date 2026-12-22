/**
 * Catching a page that is still moving: a back begun while the push that
 * opened the page is settling continues from where the page is.
 */
import { createApp, defineComponent, h, nextTick, type Component } from "vue";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import {
  back,
  createOriginScene,
  defineOriginChoreography,
  forward,
  gesture,
  OriginGesture,
  OriginScene,
  originView,
  progress,
  reverseChoreography,
  slideLeft,
  slideRight,
  type OriginGestureCompletionContext,
  type OriginGestureDefinition,
} from "../src";

const apps: Array<ReturnType<typeof createApp>> = [];

beforeEach(() => {
  // Springs never advance, so a settling page stays exactly where it is.
  vi.stubGlobal("matchMedia", () => ({ matches: false }));
  vi.stubGlobal("requestAnimationFrame", () => 0);
});
afterEach(() => {
  for (const app of apps.splice(0)) app.unmount();
  document.body.innerHTML = "";
  vi.unstubAllGlobals();
});

const Page: Component = defineComponent({ render: () => h("div", "page") });
const WIDTH = 200;

/** A scene whose page Y was released `pushed` of the way in, still settling. */
async function settlingPush(pushed: number, target = Page, motion = slideLeft) {
  const scene = createOriginScene({
    initial: originView(Page, undefined, { key: "x" }),
  });
  const x = scene.nodes.value[0]!.key;
  const push = await scene.begin(x, forward(originView(target), motion));
  push.update(pushed);
  void push.finish({ commit: true });
  return { scene, x, y: push.targetKey };
}

describe("a back that catches a settling push", () => {
  it("starts where the push had got to, without moving either page", async () => {
    const { scene, x, y } = await settlingPush(0.7);
    // Rounded: the two choreographies compute the same pose separately.
    const poses = () =>
      [x, y].map((key) =>
        scene
          .styleForNode(key)
          .transform!.replace(/[\d.]+/g, (n) => Number(n).toFixed(4)),
      );
    const before = poses();

    const handle = await scene.begin(y, back(slideRight));

    expect(handle.startProgress).toBeCloseTo(0.3);
    expect(scene.operations.value).toMatchObject([
      { history: "back", startProgress: handle.startProgress },
    ]);
    expect(poses()).toEqual(before);
  });

  it("starts at zero once the push has come to rest", async () => {
    const { scene, y } = await settlingPush(1);
    const handle = await scene.begin(y, back(slideRight));
    expect(handle.startProgress).toBe(0);
  });

  it("counts the commit threshold over the part that is left", async () => {
    // 90% of the back is already done; 25% of the last 10% is 2.5%.
    for (const [dragged, committed] of [
      [0.02, false],
      [0.03, true],
    ] as const) {
      const { scene, y } = await settlingPush(0.1);
      const handle = await scene.begin(y, back(slideRight));
      handle.update(handle.startProgress + dragged);
      await expect(handle.finish({ animate: false })).resolves.toBe(committed);
    }
  });

  it("can be dragged the other way to finish the push by hand", async () => {
    const { scene, x, y } = await settlingPush(0.7);
    const handle = await scene.begin(y, back(slideRight));
    handle.update(0);
    expect(scene.styleForNode(y).transform).toContain("translate3d(0.0000%");
    await expect(handle.finish({ animate: false })).resolves.toBe(false);
    expect(scene.nodes.value.map(({ key, state }) => [key, state])).toEqual([
      [x, "parked"],
      [y, "active"],
    ]);
  });

  it("catches a drawer on its way out and can leave it open", async () => {
    const drawer = defineOriginChoreography({
      persistAtRest: true,
      effects: ({ progress }) => ({
        source: { transform: `translateX(${progress * 60}px)` },
      }),
    });
    const { scene, x, y } = await settlingPush(0.5, Page, drawer);
    const handle = await scene.begin(y, back(reverseChoreography(drawer)));
    expect(scene.styleForNode(x).transform).toBe("translateX(30px)");
    await handle.cancel({ animate: false });
    // Reconnected to its open resting pose.
    expect(scene.styleForNode(x).transform).toBe("translateX(60px)");
    expect(scene.nodes.value.map(({ state }) => state)).toEqual([
      "exposed",
      "active",
    ]);
  });
});

describe("a finger that catches a settling push", () => {
  function pointer(type: string, clientX: number, timeStamp: number) {
    const event = new PointerEvent(type, {
      bubbles: true,
      cancelable: true,
      buttons: type === "pointerup" ? 0 : 1,
      isPrimary: true,
      pointerId: 1,
      clientX,
      clientY: 0,
    });
    Object.defineProperty(event, "timeStamp", { value: timeStamp });
    return event;
  }
  async function flush() {
    for (let i = 0; i < 4; i += 1) await new Promise((r) => setImmediate(r));
  }

  /** Catch a page pushed `pushed` of the way in with `definition`. */
  async function mount(pushed: number, definition: OriginGestureDefinition) {
    const Swipeable = defineComponent({
      render: () => h(OriginGesture, { id: "host", gesture: definition }),
    });
    const setup = await settlingPush(pushed, Swipeable);
    const root = document.createElement("div");
    document.body.append(root);
    const app = createApp({
      render: () => h(OriginScene, { scene: setup.scene }),
    });
    apps.push(app);
    app.mount(root);
    await nextTick();
    const host = root.querySelector("#host") as HTMLElement;
    Object.defineProperty(host, "clientWidth", { value: WIDTH });
    const dispatch = async (type: string, x: number, time: number) => {
      host.dispatchEvent(pointer(type, x, time));
      await flush();
    };
    return { ...setup, dispatch };
  }
  const swipeBack = gesture.to.right().navigate(() => back());

  it("moves the page exactly as far as the finger", async () => {
    const { scene, dispatch } = await mount(0.7, swipeBack.animate(slideRight));
    await dispatch("pointerdown", 100, 0);
    await dispatch("pointermove", 110, 100);
    expect(scene.operations.value[0]!.progress).toBeCloseTo(0.3);
    await dispatch("pointermove", 110 + WIDTH * 0.2, 200);
    expect(scene.operations.value[0]!.progress).toBeCloseTo(0.5);
    // Back past where it was caught.
    await dispatch("pointermove", 110 - WIDTH * 0.1, 300);
    expect(scene.operations.value[0]!.progress).toBeCloseTo(0.2);
  });

  it("measures arming and .complete() over the part that is left", async () => {
    const cues: string[] = [];
    const released: OriginGestureCompletionContext[] = [];
    const { dispatch, scene } = await mount(
      0.5,
      gesture.to
        .right()
        .complete((context) => {
          released.push(context);
          return progress(40)(context);
        })
        .navigate(() => back())
        .onArm(() => cues.push("arm"))
        .onDisarm(() => cues.push("disarm"))
        .animate(slideRight),
    );
    await dispatch("pointerdown", 0, 0);
    await dispatch("pointermove", 10, 100);
    // Half is left, so 40% of it is 20% of the width.
    await dispatch("pointermove", 10 + WIDTH * 0.19, 1000);
    expect(cues).toEqual([]);
    await dispatch("pointermove", 10 + WIDTH * 0.21, 2000);
    expect(cues).toEqual(["arm"]);
    await dispatch("pointermove", 10 + WIDTH * 0.1, 3000);
    expect(cues).toEqual(["arm", "disarm"]);
    await dispatch("pointerup", 10 + WIDTH * 0.25, 5000);

    const last = released.at(-1)!;
    expect(last.progress).toBeCloseTo(0.5);
    expect(last.distance).toBeCloseTo(WIDTH * 0.25);
    expect(scene.operations.value[0]!.intent).toBe("commit");
  });
});
