import {
  createApp,
  defineComponent,
  h,
  nextTick,
  shallowRef,
  type Component,
  type ComponentOptions,
} from "vue";
import { afterEach, describe, expect, it, vi } from "vitest";
import {
  back,
  createOriginScene,
  defineOriginChoreography,
  forward,
  gesture,
  OriginScene,
  originView,
  slideLeft,
  useOriginGesture,
  type OriginChoreographyContext,
  type OriginGestureDefinition,
} from "../src";
import type { OriginScene as Scene } from "../src/scene/types";

const apps: Array<ReturnType<typeof createApp>> = [];
afterEach(() => {
  for (const app of apps.splice(0)) app.unmount();
  document.body.innerHTML = "";
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
});

const view = (name: string): Component =>
  defineComponent({
    name,
    render: () => h("button", { "data-test-view": name }, name),
  });

function mount(scene: Scene, mixin: ComponentOptions = {}) {
  const element = document.createElement("div");
  document.body.append(element);
  const app = createApp({ render: () => h(OriginScene, { scene }) });
  app.mixin(mixin);
  apps.push(app);
  app.mount(element);
  return element;
}

const hostOf = (element: HTMLElement, nodeKey: string) =>
  element.querySelector(`[data-origin-node="${nodeKey}"]`) as HTMLElement;

/** Hold animation frames so a test can inspect an operation mid-settle. */
function holdFrames() {
  vi.stubGlobal("matchMedia", () => ({ matches: false }));
  const frames: FrameRequestCallback[] = [];
  vi.spyOn(window, "requestAnimationFrame").mockImplementation((callback) => {
    frames.push(callback);
    return frames.length;
  });
  let time = performance.now();
  return async function settle() {
    while (frames.length) {
      time += 16;
      frames.shift()!(time);
      await nextTick();
    }
    await nextTick();
  };
}

describe("useOriginGesture host", () => {
  const pullDown = (scroller: string) =>
    gesture.from
      .scrollEdge(scroller, "top")
      .to.down()
      .navigate(() => null)
      .animate(slideLeft);
  /** A page binding `definition` that also keeps a ref to its own element. */
  function mountHost(definition: OriginGestureDefinition) {
    vi.stubGlobal("CSS", { supports: () => true });
    const element = shallowRef<HTMLElement | null>(null);
    const tag = shallowRef("div");
    let renders = 0;
    const Root = defineComponent({
      setup() {
        const binding = useOriginGesture(definition);
        return () => {
          renders += 1;
          return h(
            tag.value,
            { ref: element, class: "host", ...binding.value },
            h("div", { class: "list" }),
          );
        };
      },
    });
    mount(createOriginScene({ initial: originView(Root) }));
    return { element, tag, renders: () => renders };
  }

  it("leaves ref to the application and renders once", async () => {
    const { element, renders } = mountHost(
      gesture.to
        .left()
        .navigate(() => null)
        .animate(slideLeft),
    );
    for (let index = 0; index < 5; index += 1) await nextTick();
    expect(element.value?.className).toBe("host");
    expect(renders()).toBe(1);
  });

  it("finds a selector's scroller in the element, also after it is replaced", async () => {
    const { element, tag } = mountHost(pullDown(".list"));
    const scrollTo = async (scrollTop: number) => {
      const list = element.value!.querySelector<HTMLElement>(".list")!;
      list.scrollTop = scrollTop;
      list.dispatchEvent(new Event("scroll"));
      await nextTick();
      return list.style.getPropertyValue("--butter-touch-action");
    };
    // Only at the top does the gesture claim a downward pull in the list.
    expect(await scrollTo(0)).toBe("pan-x pan-down");
    expect(await scrollTo(50)).toBe("manipulation");

    tag.value = "section";
    await nextTick();
    expect(element.value!.tagName).toBe("SECTION");
    expect(await scrollTo(0)).toBe("pan-x pan-down");
    expect(await scrollTo(50)).toBe("manipulation");
  });
});

describe("host measurement", () => {
  const recorded = (measure?: boolean) => {
    const contexts: OriginChoreographyContext[] = [];
    const choreography = defineOriginChoreography({
      measure,
      effects: (context) => {
        contexts.push(context);
        return {};
      },
    });
    return { contexts, choreography };
  };

  it("skips measuring hosts for a choreography that opts out", async () => {
    vi.stubGlobal("matchMedia", () => ({ matches: true }));
    const scene = createOriginScene({ initial: originView(view("A")) });
    mount(scene);
    await nextTick();
    const measure = vi.spyOn(HTMLElement.prototype, "getBoundingClientRect");
    const { contexts, choreography } = recorded(false);

    const handle = await scene.begin(
      scene.nodes.value[0]!.key,
      forward(originView(view("B")), choreography),
    );
    handle.update(0.5);
    for (const node of scene.nodes.value) scene.styleForNode(node.key);

    const hosts = [...document.querySelectorAll(".butter-node")];
    expect(
      measure.mock.contexts.filter((it) => hosts.includes(it as Element)),
    ).toEqual([]);
    expect(contexts.length).toBeGreaterThan(0);
    for (const context of contexts) {
      expect(context.originRect).toBeUndefined();
      expect(context.targetRect).toBeUndefined();
    }
  });

  it("still measures both hosts by default", async () => {
    vi.stubGlobal("matchMedia", () => ({ matches: true }));
    const scene = createOriginScene({ initial: originView(view("A")) });
    mount(scene);
    await nextTick();
    const { contexts, choreography } = recorded();

    const handle = await scene.begin(
      scene.nodes.value[0]!.key,
      forward(originView(view("B")), choreography),
    );
    handle.update(0.5);
    for (const node of scene.nodes.value) scene.styleForNode(node.key);

    expect(contexts.at(-1)!.originRect).toBeDefined();
    expect(contexts.at(-1)!.targetRect).toBeDefined();
  });

  it("built-in presets opt out", () => {
    expect(slideLeft.measure).toBe(false);
  });
});

describe("retained pages", () => {
  it("do not re-render while other pages push and go back", async () => {
    vi.stubGlobal("matchMedia", () => ({ matches: true }));
    const scene = createOriginScene({ initial: originView(view("Page 0")) });
    const updated: string[] = [];
    mount(scene, {
      updated() {
        if (this.$options.name === "OriginNodeHost")
          updated.push(this.node.key);
      },
    });
    const top = () => scene.nodes.value.at(-1)!.key;
    for (let index = 1; index <= 5; index += 1)
      await scene.perform(
        top(),
        forward(originView(view(`Page ${index}`)), slideLeft),
      );
    await nextTick();
    const retained = scene.nodes.value.slice(0, -1).map(({ key }) => key);
    updated.length = 0;

    await scene.perform(top(), forward(originView(view("Page 6")), slideLeft));
    await scene.perform(top(), back(slideLeft));
    await nextTick();

    expect(updated.length).toBeGreaterThan(0);
    expect(updated.filter((key) => retained.includes(key))).toEqual([]);
  });
});

describe("inert hosts", () => {
  it("keeps a committing source out of inert until it settles", async () => {
    const settle = holdFrames();
    const scene = createOriginScene({ initial: originView(view("A")) });
    const element = mount(scene);
    await nextTick();
    const sourceKey = scene.nodes.value[0]!.key;
    const source = hostOf(element, sourceKey);
    const button = source.querySelector("button")!;
    button.focus();
    expect(document.activeElement).toBe(button);

    const handle = await scene.begin(
      sourceKey,
      forward(originView(view("B")), slideLeft),
    );
    const finished = handle.finish({ commit: true });
    await nextTick();

    // Mid-settle: input is blocked without restyling the subtree.
    expect(scene.isNodeInteractive(sourceKey)).toBe(false);
    expect(source.style.pointerEvents).toBe("none");
    expect(source.hasAttribute("inert")).toBe(false);
    expect(source.hasAttribute("aria-hidden")).toBe(false);
    expect(document.activeElement).not.toBe(button);

    await settle();
    expect(await finished).toBe(true);
    expect(source.hasAttribute("inert")).toBe(true);
    expect(source.getAttribute("aria-hidden")).toBe("true");
  });

  it("makes a revealed node interactive as soon as back begins", async () => {
    const settle = holdFrames();
    const scene = createOriginScene({ initial: originView(view("A")) });
    const element = mount(scene);
    await nextTick();
    const pageKey = scene.nodes.value[0]!.key;

    const open = await scene.begin(
      pageKey,
      forward(originView(view("B")), slideLeft),
    );
    const opened = open.finish({ commit: true });
    await settle();
    await opened;
    const page = hostOf(element, pageKey);
    expect(page.hasAttribute("inert")).toBe(true);

    const close = await scene.begin(open.targetKey, back(slideLeft));
    await nextTick();
    expect(page.hasAttribute("inert")).toBe(false);
    expect(page.hasAttribute("aria-hidden")).toBe(false);

    const closed = close.finish({ commit: true });
    await settle();
    expect(await closed).toBe(true);
    expect(page.hasAttribute("inert")).toBe(false);
  });

  it("restores a cancelled source without ever making it inert", async () => {
    const settle = holdFrames();
    const scene = createOriginScene({ initial: originView(view("A")) });
    const element = mount(scene);
    await nextTick();
    const sourceKey = scene.nodes.value[0]!.key;
    const source = hostOf(element, sourceKey);
    const toggles: string[] = [];
    new MutationObserver((records) => {
      for (const record of records) toggles.push(record.attributeName!);
    }).observe(source, { attributeFilter: ["inert", "aria-hidden"] });

    const handle = await scene.begin(
      sourceKey,
      forward(originView(view("B")), slideLeft),
    );
    const committing = handle.finish({ commit: true });
    await nextTick();
    // Caught mid-settle and cancelled.
    handle.update(0.4);
    const cancelled = handle.finish({ commit: false });
    await settle();

    expect(await cancelled).toBe(false);
    expect(await committing).toBe(false);
    expect(scene.isNodeInteractive(sourceKey)).toBe(true);
    await nextTick();
    expect(toggles).toEqual([]);
    expect(source.hasAttribute("inert")).toBe(false);
  });
});

describe("scene diagnostics", () => {
  it("isolates warnings and skips pose reads unless debug is enabled", async () => {
    const warn = vi.spyOn(console, "warn").mockImplementation(() => {});
    const style = vi.spyOn(globalThis, "getComputedStyle");
    let opacity = "1";
    style.mockImplementation(
      () =>
        ({
          opacity,
          transform: "none",
          visibility: "visible",
        }) as CSSStyleDeclaration,
    );
    const action = forward(originView(view("Target")), slideLeft);
    for (const debug of [undefined, true, true]) {
      const scene = createOriginScene({
        initial: originView(view("Home")),
        debug,
      });
      const key = scene.roots.value[0]!;
      scene.registerElement(key, document.createElement("div"));
      for (let i = 0; i < 2; i++) {
        opacity = "1";
        const pending = scene.begin(key, action);
        opacity = "0";
        await (await pending).cancel({ animate: false });
      }
      if (!debug) {
        expect(style).not.toHaveBeenCalled();
        expect(scene.lastTransition.value).toBeNull();
      }
    }
    expect(
      warn.mock.calls.filter(([message]) =>
        String(message).includes("moved node"),
      ),
    ).toHaveLength(2);
  });

  it("tracks preparation, interaction and spring frames per operation", async () => {
    let now = 10;
    vi.spyOn(performance, "now").mockImplementation(() => now);
    const settle = holdFrames();
    const scene = createOriginScene({
      initial: originView(view("Home")),
      debug: true,
    });
    const action = forward(originView(view("Target")), slideLeft);
    const key = scene.roots.value[0]!;
    const pending = scene.begin(key, action);
    now = 14;
    const handle = await pending;
    now = 30;
    await handle.cancel({ animate: false });
    expect(scene.lastTransition.value).toEqual({
      operationId: handle.id,
      committed: false,
      preparationMs: 4,
      durationMs: 20,
      springFrames: 0,
      maxFrameMs: 0,
    });

    const second = await scene.begin(key, action);
    const result = second.finish({ commit: true });
    await settle();
    await result;
    expect(scene.lastTransition.value?.committed).toBe(true);
    expect(scene.lastTransition.value?.springFrames).toBeGreaterThan(1);
    expect(scene.lastTransition.value?.maxFrameMs).toBe(16);
  });

  it("generates mounted node keys independently in each scene", () => {
    const create = () =>
      createOriginScene({
        initial: [originView(view("Home")), originView(view("Home"))],
      });
    const keys = create().roots.value;
    expect(new Set(keys).size).toBe(2);
    expect(create().roots.value).toEqual(keys);
  });
});
