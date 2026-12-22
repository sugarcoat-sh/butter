import {
  createApp,
  defineComponent,
  h,
  nextTick,
  shallowRef,
  type Component,
} from "vue";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import {
  allOf,
  anyOf,
  atScrollEdge,
  createOriginScene,
  defineOriginChoreography,
  forward,
  gesture,
  nearEdge,
  OriginGesture,
  OriginGestureSurface,
  OriginScene,
  originView,
  startedIn,
  type OriginChoreographyContext,
  type OriginGestureDefinition,
  type OriginGestureStartContext,
} from "../src";
import { DirectionalTracker } from "../src/gesture/tracker";
import { stepSpring } from "../src/scene/spring";

const apps: Array<ReturnType<typeof createApp>> = [];
afterEach(() => {
  for (const app of apps.splice(0)) app.unmount();
  document.body.innerHTML = "";
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
});

const contexts: OriginChoreographyContext[] = [];
const motion = defineOriginChoreography({
  name: "v2-test",
  effects: (context) => {
    contexts.push(context);
    return { target: { opacity: context.progress } };
  },
});
const Target: Component = defineComponent({ render: () => h("div", "T") });
const toTarget = () => forward(originView(Target));

function pointer(
  type: string,
  clientX: number,
  clientY: number,
  timeStamp: number,
) {
  const event = new PointerEvent(type, {
    bubbles: true,
    cancelable: true,
    button: 0,
    // Like a browser: the primary button is held until it is released.
    buttons: type === "pointerup" || type === "pointercancel" ? 0 : 1,
    isPrimary: true,
    pointerId: 1,
    clientX,
    clientY,
  });
  Object.defineProperty(event, "timeStamp", { value: timeStamp });
  return event;
}

function touchmove() {
  return new TouchEvent("touchmove", { bubbles: true, cancelable: true });
}

async function flush() {
  for (let i = 0; i < 4; i += 1) await new Promise((r) => setTimeout(r, 0));
}

async function mount(root: Component) {
  vi.stubGlobal("matchMedia", () => ({ matches: true }));
  const scene = createOriginScene({ initial: originView(root) });
  const element = document.createElement("div");
  document.body.append(element);
  const app = createApp({ render: () => h(OriginScene, { scene }) });
  apps.push(app);
  app.mount(element);
  await nextTick();
  const host = element.querySelector("#host") as HTMLElement;
  Object.defineProperties(host, {
    clientWidth: { configurable: true, value: 200 },
    clientHeight: { configurable: true, value: 400 },
  });
  host.getBoundingClientRect = () =>
    ({ top: 0, left: 0, width: 200, height: 400 }) as DOMRect;
  return { scene, host };
}

const hostFor = (
  definition: OriginGestureDefinition,
  children?: () => unknown,
) =>
  defineComponent({
    setup: () => () =>
      h(OriginGesture, { id: "host", gesture: definition }, () =>
        children ? children() : "host",
      ),
  });

describe("recognition and native scrolling", () => {
  const leftward = gesture.to.left().navigate(toTarget).animate(motion);

  it("leaves scrolling to the browser through touch-action alone", async () => {
    const { scene, host } = await mount(hostFor(leftward));
    // A horizontal gesture keeps native vertical panning.
    expect(host.style.touchAction).toBe("pan-y");
    host.dispatchEvent(pointer("pointerdown", 150, 100, 0));
    host.dispatchEvent(pointer("pointermove", 140, 101, 16));
    await flush();
    const move = touchmove();
    host.dispatchEvent(move);
    // Ordinary gestures never block touchmove, so the browser never waits.
    expect(move.defaultPrevented).toBe(false);
    expect(scene.operations.value).toHaveLength(1);
  });

  it("recognizes a swipe that starts with a vertical wobble", async () => {
    const { scene, host } = await mount(hostFor(leftward));
    host.dispatchEvent(pointer("pointerdown", 150, 100, 0));
    host.dispatchEvent(pointer("pointermove", 149, 104, 16));
    host.dispatchEvent(pointer("pointermove", 148, 107, 32));
    host.dispatchEvent(pointer("pointermove", 120, 108, 48));
    await flush();
    expect(scene.operations.value).toHaveLength(1);
  });

  it("recognizes a swipe that starts with a wind-up the wrong way", async () => {
    const { scene, host } = await mount(hostFor(leftward));
    host.dispatchEvent(pointer("pointerdown", 150, 100, 0));
    host.dispatchEvent(pointer("pointermove", 153, 100, 16));
    host.dispatchEvent(pointer("pointermove", 156, 100, 32));
    host.dispatchEvent(pointer("pointermove", 120, 100, 48));
    await flush();
    expect(scene.operations.value).toHaveLength(1);
  });

  it("claims touch-action per axis like native scrolling expects", async () => {
    const down = gesture.to.down().navigate(toTarget).animate(motion);
    const scroller = shallowRef<HTMLElement | null>(null);
    const dismiss = gesture.from
      .scrollEdge(scroller, "top")
      .to.down()
      .navigate(toTarget)
      .animate(motion);
    const surface = (gestures: OriginGestureDefinition[]) =>
      defineComponent({
        setup: () => () =>
          h(OriginGestureSurface, { id: "host", gestures }, () => "x"),
      });
    expect(
      (await mount(surface([leftward, down]))).host.style.touchAction,
    ).toBe("none");
    document.body.innerHTML = "";
    // A scroll-edge gesture at its edge reserves only its own pan: with the
    // horizontal gesture claiming pan-x, only scrolling down remains.
    expect(
      (await mount(surface([leftward, dismiss]))).host.style.touchAction,
    ).toBe("pan-down");
  });
});

describe("scroll edges", () => {
  const scroller = shallowRef<HTMLElement | null>(null);
  const dismiss = gesture.from
    .scrollEdge(scroller, "top")
    .to.down()
    .navigate(toTarget)
    .animate(motion);

  async function mountWithScroller(scrollTop: number) {
    const Root = hostFor(dismiss, () =>
      h("div", {
        id: "list",
        ref: (element) => (scroller.value = element as HTMLElement | null),
      }),
    );
    const mounted = await mount(Root);
    let top = scrollTop;
    Object.defineProperty(scroller.value!, "scrollTop", {
      get: () => top,
      configurable: true,
    });
    const scrollTo = async (value: number) => {
      top = value;
      scroller.value!.dispatchEvent(new Event("scroll"));
      await nextTick();
    };
    await scrollTo(scrollTop);
    return { ...mounted, scrollTo };
  }

  describe("with directional touch-action", () => {
    it("reserves only the dismiss pan while the list is at the top", async () => {
      const { host, scrollTo } = await mountWithScroller(0);
      // Dragging up still scrolls natively; dragging down is the gesture's.
      const inList = () =>
        scroller.value!.style.getPropertyValue("--butter-touch-action");
      expect(inList()).toBe("pan-x pan-down");
      await scrollTo(120);
      expect(inList()).toBe("manipulation");
      // Around the list nothing scrolls, so the gesture keeps its pan there.
      expect(host.style.touchAction).toBe("pan-x pan-down");
      await scrollTo(0);
      expect(inList()).toBe("pan-x pan-down");
    });

    it("never blocks touchmove", async () => {
      const { host } = await mountWithScroller(0);
      host.dispatchEvent(pointer("pointerdown", 100, 100, 0));
      host.dispatchEvent(pointer("pointermove", 100, 118, 16));
      const move = touchmove();
      host.dispatchEvent(move);
      expect(move.defaultPrevented).toBe(false);
    });

    it("starts a downward drag only when the scroller is at the top", async () => {
      const atTop = await mountWithScroller(0);
      atTop.host.dispatchEvent(pointer("pointerdown", 100, 100, 0));
      atTop.host.dispatchEvent(pointer("pointermove", 100, 140, 16));
      await flush();
      expect(atTop.scene.operations.value).toHaveLength(1);
    });

    it("leaves a scrolled list to scroll", async () => {
      const { scene } = await mountWithScroller(120);
      const list = scroller.value!;
      list.dispatchEvent(pointer("pointerdown", 100, 100, 0));
      list.dispatchEvent(pointer("pointermove", 100, 140, 16));
      await flush();
      expect(scene.operations.value).toHaveLength(0);
    });

    it("starts outside a scrolled list, such as on a sheet's header", async () => {
      const { scene, host } = await mountWithScroller(120);
      host.dispatchEvent(pointer("pointerdown", 100, 20, 0));
      host.dispatchEvent(pointer("pointermove", 100, 60, 16));
      await flush();
      expect(scene.operations.value).toHaveLength(1);
    });
  });

  describe("without directional touch-action (Safari)", () => {
    beforeEach(() => {
      vi.stubGlobal("CSS", { supports: () => false });
    });

    it("keeps the axis pannable and claims touches from JavaScript", async () => {
      const atTop = await mountWithScroller(0);
      expect(atTop.host.style.touchAction).toBe("manipulation");
      atTop.host.dispatchEvent(pointer("pointerdown", 100, 100, 0));
      // The browser's first cancelable touchmove arrives after its slop.
      atTop.host.dispatchEvent(pointer("pointermove", 101, 118, 16));
      const first = touchmove();
      atTop.host.dispatchEvent(first);
      expect(first.defaultPrevented).toBe(true);
      atTop.host.dispatchEvent(pointer("pointermove", 100, 140, 32));
      await flush();
      expect(atTop.scene.operations.value).toHaveLength(1);
    });

    it("claims a pull outside a scrolled list, but not in it", async () => {
      const { scene, host } = await mountWithScroller(120);
      const pull = async (target: HTMLElement) => {
        target.dispatchEvent(pointer("pointerdown", 100, 20, 0));
        target.dispatchEvent(pointer("pointermove", 100, 38, 16));
        const move = touchmove();
        target.dispatchEvent(move);
        target.dispatchEvent(pointer("pointerup", 100, 38, 1000));
        await flush();
        return move.defaultPrevented;
      };
      expect(await pull(scroller.value!)).toBe(false);
      expect(await pull(host)).toBe(true);
      expect(scene.operations.value).toHaveLength(0);
    });

    it("lets an upward drag at the top scroll the list", async () => {
      const atTop = await mountWithScroller(0);
      atTop.host.dispatchEvent(pointer("pointerdown", 100, 200, 0));
      atTop.host.dispatchEvent(pointer("pointermove", 100, 180, 16));
      const move = touchmove();
      atTop.host.dispatchEvent(move);
      expect(move.defaultPrevented).toBe(false);
    });
  });
});

describe("start-rule helpers", () => {
  const host = document.createElement("div");
  host.innerHTML = `<div class="handle"><span id="inner"></span></div><p id="body"></p>`;
  const context = (target: Element, localX = 100): OriginGestureStartContext =>
    ({
      event: { target } as unknown as PointerEvent,
      origin: {} as never,
      host,
      bounds: { top: 0, left: 0, width: 200, height: 400 },
      point: { clientX: localX, clientY: 10, localX, localY: 10 },
    }) as OriginGestureStartContext;

  it("matches pointer-down inside a selector", () => {
    expect(startedIn(".handle")(context(host.querySelector("#inner")!))).toBe(
      true,
    );
    expect(startedIn(".handle")(context(host.querySelector("#body")!))).toBe(
      false,
    );
  });

  it("composes with anyOf and allOf", () => {
    const body = host.querySelector("#body")!;
    const nearLeft = nearEdge("left", 40);
    expect(anyOf(startedIn(".handle"), nearLeft)(context(body, 20))).toBe(true);
    expect(anyOf(startedIn(".handle"), nearLeft)(context(body, 100))).toBe(
      false,
    );
    expect(allOf(startedIn("p"), nearLeft)(context(body, 20))).toBe(true);
    expect(allOf(startedIn("p"), nearLeft)(context(body, 100))).toBe(false);
  });

  it("checks scroll edges, treating a missing scroller as at the edge", () => {
    const list = document.createElement("div");
    Object.defineProperties(list, {
      scrollTop: { value: 0 },
      clientHeight: { value: 100 },
      scrollHeight: { value: 300 },
    });
    const body = host.querySelector("#body")!;
    expect(atScrollEdge(list, "top")(context(body))).toBe(true);
    expect(atScrollEdge(list, "bottom")(context(body))).toBe(false);
    expect(atScrollEdge(null, "top")(context(body))).toBe(true);
    expect(atScrollEdge(".missing", "top")(context(body))).toBe(true);
  });
});

describe("progress", () => {
  it("measures against a custom distance and reports overshoot", async () => {
    contexts.length = 0;
    const drawer = gesture.to
      .right({ distance: 100 })
      .navigate(toTarget)
      .animate(motion);
    const { scene, host } = await mount(hostFor(drawer));
    host.dispatchEvent(pointer("pointerdown", 0, 100, 0));
    host.dispatchEvent(pointer("pointermove", 50, 100, 16));
    await flush();
    host.dispatchEvent(pointer("pointermove", 180, 100, 32));
    await flush();
    // Recognized at x=50, so progress is (180 - 50) / 100 on a 200px host:
    // clamped to 1, 0.3 overshoot.
    expect(scene.operations.value[0]).toMatchObject({ progress: 1 });
    expect(scene.operations.value[0]!.overshoot).toBeCloseTo(0.3);
    scene.styleForNode(scene.operations.value[0]!.targetKey);
    expect(contexts.at(-1)!.overshoot).toBeCloseTo(0.3);

    host.dispatchEvent(pointer("pointermove", 30, 100, 48));
    await flush();
    expect(scene.operations.value[0]).toMatchObject({ progress: 0 });
    expect(scene.operations.value[0]!.overshoot).toBeCloseTo(-0.2);
  });

  it("averages velocity over recent samples instead of the last step", () => {
    const tracker = new DirectionalTracker(
      "right",
      { clientX: 0, clientY: 0, timeStamp: 0 },
      100,
    );
    // Steady 1px/ms with one jittery, late sample.
    for (const [x, t] of [
      [16, 16],
      [32, 32],
      [48, 48],
      [52, 50],
      [80, 80],
    ] as const)
      tracker.sample({ clientX: x, clientY: 0, timeStamp: t });
    expect(tracker.velocity).toBeCloseTo(10, 0); // 1px/ms over 100px.

    // Held still for longer than the window: the flick is over.
    tracker.sample({ clientX: 80, clientY: 0, timeStamp: 300 });
    expect(tracker.velocity).toBe(0);
  });

  it.each([0, 100, 500, 1500, 5000])(
    "measures a flick after a %ims pause like any other",
    (pause) => {
      const flick = (steps: readonly number[]) => {
        const tracker = new DirectionalTracker(
          "left",
          { clientX: 390, clientY: 0, timeStamp: 0 },
          390,
        );
        // A slow pull to 60%, and nothing at all while the finger rests.
        for (let i = 1; i <= 20; i += 1)
          tracker.sample({
            clientX: 390 - (234 * i) / 20,
            clientY: 0,
            timeStamp: i * 40,
          });
        steps.forEach((x, i) =>
          tracker.sample({
            clientX: 156 + x,
            clientY: 0,
            timeStamp: 800 + pause + (i + 1) * 12,
          }),
        );
        return tracker.velocity;
      };
      expect(flick([20, 45, 70, 95])).toBeLessThan(-1);
      expect(flick([-20, -45, -70, -95])).toBeGreaterThan(1);
    },
  );
});

describe("springs", () => {
  it("uses the choreography's stiffness and damping", () => {
    const soft = stepSpring({ position: 0, velocity: 0 }, 1, 16, {
      stiffness: 80,
    });
    const stiff = stepSpring({ position: 0, velocity: 0 }, 1, 16, {
      stiffness: 600,
    });
    expect(stiff.position).toBeGreaterThan(soft.position);
    const unchanged = stepSpring({ position: 0, velocity: 0 }, 1, 16);
    expect(unchanged.position).toBeGreaterThan(soft.position);
  });
});

describe(".onArm() and .onDisarm()", () => {
  it("fire when the drag crosses the commit threshold", async () => {
    const events: string[] = [];
    const definition = gesture.to
      .left()
      .navigate(toTarget)
      .onArm(({ progress }) => events.push(`arm ${progress.toFixed(2)}`))
      .onDisarm(({ progress }) => events.push(`disarm ${progress.toFixed(2)}`))
      .animate(motion);
    const { host } = await mount(hostFor(definition));
    host.dispatchEvent(pointer("pointerdown", 190, 100, 0));
    for (const [x, t] of [
      [180, 16],
      [160, 32],
      [130, 48],
      [100, 64],
      [150, 80],
      [90, 96],
    ] as const) {
      host.dispatchEvent(pointer("pointermove", x, 100, t));
      await flush();
    }
    // Default arming is distance-based: 25% of the 200px host is 50px,
    // measured from x=180 where the gesture was recognized.
    expect(events).toEqual(["arm 0.25", "disarm 0.15", "arm 0.45"]);
  });
});

describe("the order of a drag's hooks", () => {
  /** A left swipe on a 200px host that logs every hook. */
  function logged(navigate: () => unknown = toTarget) {
    const events: string[] = [];
    const definition = gesture.to
      .left()
      .navigate(navigate as typeof toTarget)
      .onArm(() => events.push("arm"))
      .onDisarm(() => events.push("disarm"))
      .onCommit(() => events.push("commit"))
      .onCancel(() => events.push("cancel"))
      .animate(motion);
    return { events, definition };
  }
  /** Press at x=190 and move through `path`; recognized at the first point. */
  async function drag(host: HTMLElement, path: [x: number, time: number][]) {
    host.dispatchEvent(pointer("pointerdown", 190, 100, 0));
    for (const [x, time] of path) {
      host.dispatchEvent(pointer("pointermove", x, 100, time));
      await flush();
    }
  }
  const armed: [number, number][] = [
    [180, 100],
    [100, 1000],
  ];

  it("ends a flick back with onCancel, not onDisarm", async () => {
    const { events, definition } = logged();
    const { host, scene } = await mount(hostFor(definition));
    await drag(host, armed);
    // Still past the threshold, but moving back fast.
    host.dispatchEvent(pointer("pointermove", 115, 100, 1200));
    await flush();
    host.dispatchEvent(pointer("pointerup", 120, 100, 1210));
    // Inside the pointer-up, before the page has moved.
    expect(events).toEqual(["arm", "cancel"]);
    expect(scene.operations.value[0]).toMatchObject({ intent: "cancel" });
    await flush();
    expect(events).toEqual(["arm", "cancel"]);
  });

  it("ends an early release with onCancel", async () => {
    const { events, definition } = logged();
    const { host } = await mount(hostFor(definition));
    await drag(host, [...armed, [170, 2000]]);
    host.dispatchEvent(pointer("pointerup", 170, 100, 3000));
    await flush();
    expect(events).toEqual(["arm", "disarm", "cancel"]);
  });

  it("ends a commit with onCommit alone", async () => {
    const { events, definition } = logged();
    const { host } = await mount(hostFor(definition));
    await drag(host, armed);
    host.dispatchEvent(pointer("pointerup", 100, 100, 2000));
    host.dispatchEvent(pointer("lostpointercapture", 100, 100, 2000));
    await flush();
    expect(events).toEqual(["arm", "commit"]);
  });

  it("commits a flick that never armed", async () => {
    const { events, definition } = logged();
    const { host } = await mount(hostFor(definition));
    await drag(host, [
      [180, 16],
      [160, 32],
    ]);
    host.dispatchEvent(pointer("pointerup", 150, 100, 40));
    await flush();
    expect(events).toEqual(["commit"]);
  });

  it.each(["pointercancel", "lostpointercapture", "pointerdown"])(
    "cancels once when interrupted by %s",
    async (type) => {
      const { events, definition } = logged();
      const { host } = await mount(hostFor(definition));
      await drag(host, armed);
      host.dispatchEvent(pointer(type, 100, 100, 1100));
      expect(events).toEqual(["arm", "cancel"]);
      host.dispatchEvent(pointer("lostpointercapture", 100, 100, 1100));
      host.dispatchEvent(pointer("pointerup", 100, 100, 1200));
      await flush();
      expect(events).toEqual(["arm", "cancel"]);
    },
  );

  it("cancels when the component unmounts mid-drag", async () => {
    const { events, definition } = logged();
    const { host } = await mount(hostFor(definition));
    await drag(host, armed);
    apps.splice(0).forEach((app) => app.unmount());
    await flush();
    expect(events).toEqual(["arm", "cancel"]);
  });

  it("still ends a drag released before its operation began", async () => {
    const { events, definition } = logged();
    const { host } = await mount(hostFor(definition));
    host.dispatchEvent(pointer("pointerdown", 190, 100, 0));
    host.dispatchEvent(pointer("pointermove", 180, 100, 100));
    // Navigation has resolved, but the target has not mounted yet.
    await Promise.resolve();
    await Promise.resolve();
    host.dispatchEvent(pointer("pointerup", 178, 100, 1000));
    await flush();
    expect(events).toEqual(["cancel"]);
  });

  it("finishes one drag's hooks before the next drag's", async () => {
    const { events, definition } = logged();
    const { host } = await mount(hostFor(definition));
    await drag(host, armed);
    // The first pointer-up was lost: the next press ends that drag.
    await drag(host, armed);
    host.dispatchEvent(pointer("pointerup", 100, 100, 2000));
    await flush();
    expect(events).toEqual(["arm", "cancel", "arm", "commit"]);
  });

  it("stays silent for a drag ignored while the page springs back", async () => {
    const { events, definition } = logged();
    const { host, scene } = await mount(hostFor(definition));
    vi.stubGlobal("matchMedia", () => ({ matches: false }));
    vi.stubGlobal("requestAnimationFrame", () => 1);
    await drag(host, armed);
    host.dispatchEvent(pointer("pointercancel", 100, 100, 1100));
    await flush();
    expect(scene.operations.value[0]).toMatchObject({ phase: "settling" });
    await drag(host, armed);
    host.dispatchEvent(pointer("pointerup", 100, 100, 3000));
    await flush();
    expect(events).toEqual(["arm", "cancel"]);
  });

  it("runs nothing when navigate() declines", async () => {
    const { events, definition } = logged(() => null);
    const { host } = await mount(hostFor(definition));
    await drag(host, armed);
    host.dispatchEvent(pointer("pointerup", 100, 100, 2000));
    await flush();
    expect(events).toEqual([]);
  });
});
