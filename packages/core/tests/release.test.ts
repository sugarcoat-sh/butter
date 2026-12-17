import { createApp, defineComponent, h, nextTick } from "vue";
import { afterEach, describe, expect, it, vi } from "vitest";
import {
  allOf,
  anyOf,
  createOriginScene,
  defineOriginChoreography,
  forward,
  gesture,
  OriginScene,
  originView,
  progress,
  useOriginGesture,
  velocity,
  type OriginGestureCompletionContext,
  type OriginGestureDefinition,
} from "../src";

const mountedApps: Array<ReturnType<typeof createApp>> = [];

afterEach(() => {
  for (const app of mountedApps.splice(0)) app.unmount();
  document.body.innerHTML = "";
  vi.unstubAllGlobals();
});

const motion = defineOriginChoreography({
  name: "release-test",
  effects: ({ progress: p }) => ({ target: { opacity: p } }),
});
const Target = defineComponent({ render: () => h("div", "Target") });

const releasedAt = (p: number, v: number) =>
  ({ progress: p, velocity: v }) as OriginGestureCompletionContext;

function pointer(
  type: string,
  clientX: number,
  timeStamp: number,
  buttons = type === "pointerup" ? 0 : 1,
) {
  const event = new PointerEvent(type, {
    bubbles: true,
    cancelable: true,
    button: 0,
    buttons,
    isPrimary: true,
    pointerId: 1,
    clientX,
    clientY: 0,
  });
  Object.defineProperty(event, "timeStamp", { value: timeStamp });
  return event;
}

async function flush() {
  for (let i = 0; i < 3; i++) {
    await Promise.resolve();
    await nextTick();
  }
}

/** Mount a fresh scene whose root view binds `definition` to a 200px host. */
async function mount(definition: OriginGestureDefinition) {
  vi.stubGlobal(
    "matchMedia",
    vi.fn(() => ({ matches: true }) as MediaQueryList),
  );
  const Initial = defineComponent({
    setup() {
      const binding = useOriginGesture(definition);
      return () =>
        h("div", {
          id: "gesture-host",
          style: binding.style,
          onPointerdown: binding.onPointerdown,
          onPointermove: binding.onPointermove,
          onPointerup: binding.onPointerup,
          onPointercancel: binding.onPointercancel,
        });
    },
  });
  const scene = createOriginScene({ initial: originView(Initial) });
  const root = document.createElement("div");
  document.body.append(root);
  const app = createApp({ render: () => h(OriginScene, { scene }) });
  mountedApps.push(app);
  app.mount(root);
  await nextTick();
  const host = root.querySelector("#gesture-host") as HTMLElement;
  Object.defineProperty(host, "clientWidth", { value: 200 });
  Object.defineProperty(host, "clientHeight", { value: 200 });
  return { scene, host };
}

describe("release criteria", () => {
  it("progress() takes a percentage of the host", () => {
    expect(progress(40)(releasedAt(0.4, 0))).toBe(true);
    expect(progress(40)(releasedAt(0.39, 5))).toBe(false);
  });

  it("velocity() takes a percentage of the host per second", () => {
    expect(velocity(50)(releasedAt(0, 0.5))).toBe(true);
    expect(velocity(50)(releasedAt(1, 0.49))).toBe(false);
    // Moving back towards the start never counts as a flick.
    expect(velocity(50)(releasedAt(1, -2))).toBe(false);
  });

  it("anyOf() and allOf() combine release predicates", () => {
    const either = anyOf(progress(80), velocity(50));
    const both = allOf(progress(20), velocity(50));
    expect(either(releasedAt(0.1, 0.6))).toBe(true);
    expect(either(releasedAt(0.5, 0.1))).toBe(false);
    expect(both(releasedAt(0.3, 0.6))).toBe(true);
    expect(both(releasedAt(0.1, 0.6))).toBe(false);
  });

  it("decides a real release with .complete(anyOf(progress(), velocity()))", async () => {
    const definition = gesture.to
      .right()
      .complete(anyOf(progress(80), velocity(50)))
      .navigate(() => forward(originView(Target)))
      .animate(motion);

    /** Drag 100px of 200px (50%), then release after `holdMs`. */
    const dragHalfway = async (holdMs: number) => {
      const { scene, host } = await mount(definition);
      host.dispatchEvent(pointer("pointerdown", 0, 0));
      host.dispatchEvent(pointer("pointermove", 20, 16));
      await flush();
      host.dispatchEvent(pointer("pointermove", 100, 32));
      await flush();
      host.dispatchEvent(pointer("pointerup", 100, 32 + holdMs));
      await flush();
      return scene.nodes.value.map((node) => node.state);
    };

    // Released mid-flick (80px in 16ms): velocity(50) commits.
    expect(await dragHalfway(0)).toEqual(["parked", "active"]);
    // Held still first: no flick, and 50% is short of progress(80).
    expect(await dragHalfway(200)).toEqual(["active"]);
  });
});

describe("abandoned pointer sequences", () => {
  it("do not resume as a drag when the pointer hovers back", async () => {
    const definition = gesture.to
      .left()
      .navigate(() => forward(originView(Target)))
      .animate(motion);
    const { scene, host } = await mount(definition);

    // Pressed, then released somewhere else: this host never sees pointerup.
    host.dispatchEvent(pointer("pointerdown", 300, 0));
    // The pointer later hovers back far to the left with no button pressed.
    host.dispatchEvent(pointer("pointermove", 100, 500, 0));
    host.dispatchEvent(pointer("pointermove", 80, 516));
    await flush();
    expect(scene.operations.value).toHaveLength(0);
  });
});
