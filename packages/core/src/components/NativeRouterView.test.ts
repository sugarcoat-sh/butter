import {
  KeepAlive,
  Suspense,
  Teleport,
  Transition,
  computed,
  createApp,
  defineComponent,
  h,
  inject,
  nextTick,
  onActivated,
  onBeforeMount,
  onBeforeUnmount,
  onBeforeUpdate,
  onDeactivated,
  onMounted,
  onUnmounted,
  onUpdated,
  provide,
  reactive,
  type App,
  type Component,
  type ComputedRef,
  type InjectionKey,
  type PropType,
  type VNode,
} from "vue";
import {
  RouterView,
  createMemoryHistory,
  createRouter,
  useRoute,
  useRouter,
  type RouteLocationNormalizedLoaded,
  type RouteRecordRaw,
  type Router,
} from "vue-router";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { createNativeRouter } from "../runtime";
import type { NativeRouterRuntime } from "../types";
import {
  onNativeViewActivate,
  onNativeViewDeactivate,
  onNativeViewEvict,
  onNativeViewHide,
  onNativeViewShow,
  useNativeViewLifecycle,
} from "./lifecycle";
import NativeRouterView from "./NativeRouterView.vue";

const appValueKey: InjectionKey<string> = Symbol("compatibility-app-value");
const pageValueKey: InjectionKey<ComputedRef<string>> = Symbol(
  "compatibility-page-value",
);

interface CompatibilityState {
  revision: number;
  kept: "a" | "b";
  transitionVisible: boolean;
  teleportVisible: boolean;
  suspenseVisible: boolean;
}

interface CompatibilityFixtures {
  state: CompatibilityState;
  events: string[];
  routes: RouteRecordRaw[];
  resolveSuspense(): void;
}

interface MountedHarness {
  app: App;
  container: HTMLElement;
  native: NativeRouterRuntime;
  router: Router;
  teleportTarget: HTMLElement;
}

const mountedApps: App[] = [];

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

async function mountHarness(
  routes: RouteRecordRaw[],
  initialRoute: string,
  rootComponent?: Component,
): Promise<MountedHarness> {
  const router = createRouter({ history: createMemoryHistory(), routes });
  await router.push(initialRoute);
  await router.isReady();

  const native = createNativeRouter({ router, cache: { maxInactive: 8 } });
  const Root = defineComponent({
    name: "CompatibilityTestRoot",
    setup: () => () => h(NativeRouterView),
  });
  const app = createApp(rootComponent ?? Root);
  app.use(router);
  app.use(native);
  app.provide(appValueKey, "provided-by-app");

  const teleportTarget = document.createElement("div");
  teleportTarget.id = "compatibility-teleport";
  document.body.append(teleportTarget);
  const container = document.createElement("div");
  document.body.append(container);
  app.mount(container);
  mountedApps.push(app);
  await flushVue();

  return { app, container, native, router, teleportTarget };
}

function expectHookOrder(events: string[], prefix: string, hooks: string[]) {
  let previous = -1;
  for (const hook of hooks) {
    const index = events.indexOf(`${prefix}${hook}`);
    expect(index, `${prefix}${hook} should have fired`).toBeGreaterThan(
      previous,
    );
    previous = index;
  }
}

function createCompatibilityFixtures(): CompatibilityFixtures {
  const state = reactive<CompatibilityState>({
    revision: 0,
    kept: "a",
    transitionVisible: true,
    teleportVisible: true,
    suspenseVisible: false,
  });
  const events: string[] = [];
  let resolveSuspense!: () => void;
  const suspenseReady = new Promise<void>((resolve) => {
    resolveSuspense = resolve;
  });

  const OptionsLifecycleProbe = defineComponent({
    name: "OptionsLifecycleProbe",
    props: {
      label: { type: String, required: true },
      revision: { type: Number, required: true },
    },
    beforeCreate() {
      events.push(`options:${this.label}:beforeCreate`);
    },
    created() {
      events.push(`options:${this.label}:created`);
    },
    beforeMount() {
      events.push(`options:${this.label}:beforeMount`);
    },
    mounted() {
      events.push(`options:${this.label}:mounted`);
    },
    beforeUpdate() {
      events.push(`options:${this.label}:beforeUpdate`);
    },
    updated() {
      events.push(`options:${this.label}:updated`);
    },
    beforeUnmount() {
      events.push(`options:${this.label}:beforeUnmount`);
    },
    unmounted() {
      events.push(`options:${this.label}:unmounted`);
    },
    render() {
      return h(
        "span",
        { "data-testid": "options-revision" },
        String(this.revision),
      );
    },
  });

  const CompositionLifecycleProbe = defineComponent({
    name: "CompositionLifecycleProbe",
    props: {
      label: { type: String, required: true },
      revision: { type: Number, required: true },
    },
    setup(props) {
      const event = (hook: string) =>
        events.push(`composition:${props.label}:${hook}`);
      onBeforeMount(() => event("beforeMount"));
      onMounted(() => event("mounted"));
      onBeforeUpdate(() => event("beforeUpdate"));
      onUpdated(() => event("updated"));
      onBeforeUnmount(() => event("beforeUnmount"));
      onUnmounted(() => event("unmounted"));
      return () =>
        h(
          "span",
          { "data-testid": "composition-revision" },
          String(props.revision),
        );
    },
  });

  const KeepAliveProbe = defineComponent({
    name: "KeepAliveProbe",
    props: {
      label: { type: String, required: true },
      variant: { type: String as PropType<"a" | "b">, required: true },
    },
    setup(props) {
      const event = (hook: string) =>
        events.push(`keep:${props.label}:${props.variant}:${hook}`);
      onBeforeMount(() => event("beforeMount"));
      onMounted(() => event("mounted"));
      onActivated(() => event("activated"));
      onDeactivated(() => event("deactivated"));
      onBeforeUnmount(() => event("beforeUnmount"));
      onUnmounted(() => event("unmounted"));
      return () =>
        h(
          "span",
          { "data-testid": `keep-alive-${props.variant}` },
          props.variant,
        );
    },
  });

  const NativeLifecycleProbe = defineComponent({
    name: "NativeLifecycleProbe",
    props: { label: { type: String, required: true } },
    setup(props) {
      const lifecycle = useNativeViewLifecycle();
      const event = (hook: string) =>
        events.push(`native:${props.label}:${hook}`);
      onNativeViewActivate(() => event("activate"));
      onNativeViewDeactivate(() => event("deactivate"));
      onNativeViewShow(() => event("show"));
      onNativeViewHide(() => event("hide"));
      onNativeViewEvict((reason) => event(`evict:${String(reason)}`));
      return () =>
        h("span", {
          "data-testid": "native-lifecycle",
          "data-active": String(lifecycle.isActive.value),
          "data-visible": String(lifecycle.isVisible.value),
        });
    },
  });

  const TeleportedProbe = defineComponent({
    name: "TeleportedProbe",
    setup() {
      const route = useRoute();
      const appValue = inject(appValueKey);
      const pageValue = inject(pageValueKey);
      return () =>
        h(
          "div",
          {
            "data-testid": "teleported-probe",
            "data-route": route.fullPath,
            "data-app-value": appValue,
            "data-page-value": pageValue?.value,
          },
          `teleport revision ${state.revision}`,
        );
    },
  });

  const OptionsRouteProbe = defineComponent({
    name: "OptionsRouteProbe",
    render() {
      const route = (
        this as unknown as { $route: RouteLocationNormalizedLoaded }
      ).$route;
      return h("span", { "data-testid": "options-route" }, route.fullPath);
    },
  });

  const AsyncProbe = defineComponent({
    name: "AsyncProbe",
    async setup() {
      await suspenseReady;
      return () => h("span", { "data-testid": "suspense-ready" }, "ready");
    },
  });

  const CompatibilityPage = defineComponent({
    name: "CompatibilityPage",
    props: { id: String },
    setup(props) {
      const route = useRoute();
      const router = useRouter();
      const appValue = inject(appValueKey);
      provide(
        pageValueKey,
        computed(() => `page:${route.fullPath}`),
      );

      const transitionEvent = (hook: string) =>
        events.push(`transition:${route.fullPath}:${hook}`);

      return () => {
        const label = route.fullPath;
        return h("article", { "data-testid": "compatibility-page" }, [
          h("span", { "data-testid": "route-full-path" }, route.fullPath),
          h("span", { "data-testid": "route-name" }, String(route.name)),
          h("span", { "data-testid": "route-param" }, String(route.params.id)),
          h("span", { "data-testid": "route-prop" }, String(props.id)),
          h("span", { "data-testid": "route-query" }, String(route.query.tab)),
          h("span", { "data-testid": "route-hash" }, route.hash),
          h(
            "span",
            { "data-testid": "route-meta" },
            String(route.meta.section),
          ),
          h(
            "span",
            { "data-testid": "route-matched" },
            route.matched.map((record) => String(record.name)).join(","),
          ),
          h(
            "span",
            { "data-testid": "router-current-route" },
            router.currentRoute.value.fullPath,
          ),
          h("span", { "data-testid": "injected-app-value" }, appValue),
          h(OptionsRouteProbe),
          h(OptionsLifecycleProbe, { label, revision: state.revision }),
          h(CompositionLifecycleProbe, { label, revision: state.revision }),
          h(KeepAlive, null, {
            default: () =>
              h(KeepAliveProbe, {
                key: state.kept,
                label,
                variant: state.kept,
              }),
          }),
          h(
            Transition,
            {
              css: false,
              onBeforeEnter: () => transitionEvent("beforeEnter"),
              onEnter: (_element: Element, done: () => void) => {
                transitionEvent("enter");
                done();
              },
              onAfterEnter: () => transitionEvent("afterEnter"),
              onBeforeLeave: () => transitionEvent("beforeLeave"),
              onLeave: (_element: Element, done: () => void) => {
                transitionEvent("leave");
                done();
              },
              onAfterLeave: () => transitionEvent("afterLeave"),
            },
            {
              default: () =>
                state.transitionVisible
                  ? h(
                      "div",
                      { "data-testid": "transition-child" },
                      String(state.revision),
                    )
                  : null,
            },
          ),
          h(NativeLifecycleProbe, { label }),
          state.teleportVisible
            ? h(Teleport, { to: "#compatibility-teleport" }, h(TeleportedProbe))
            : null,
          state.suspenseVisible
            ? h(
                Suspense,
                { timeout: 0 },
                {
                  default: () => h(AsyncProbe),
                  fallback: () =>
                    h(
                      "span",
                      { "data-testid": "suspense-fallback" },
                      "loading",
                    ),
                },
              )
            : null,
        ]);
      };
    },
  });

  const UsersLayout = defineComponent({
    name: "UsersLayout",
    setup: () => () =>
      h("div", { "data-testid": "users-layout" }, h(RouterView)),
  });

  const routes: RouteRecordRaw[] = [
    {
      path: "/users",
      name: "users",
      component: UsersLayout,
      children: [
        {
          path: ":id",
          name: "user",
          component: CompatibilityPage,
          props: true,
          meta: { section: "people" },
        },
      ],
    },
    {
      path: "/other",
      name: "other",
      component: CompatibilityPage,
      meta: { section: "other" },
    },
  ];

  return { state, events, routes, resolveSuspense };
}

function textWithin(root: ParentNode, testId: string) {
  return root.querySelector(`[data-testid="${testId}"]`)?.textContent;
}

describe("NativeRouterView Vue compatibility", () => {
  it("scopes params, query, hash, metadata, route props, and nested matches to a preview", async () => {
    const fixtures = createCompatibilityFixtures();
    const { container, native, router, teleportTarget } = await mountHarness(
      fixtures.routes,
      "/users/one?tab=summary#top",
    );

    const active = container.querySelector('[data-native-role="active"]')!;
    expect(textWithin(active, "route-full-path")).toBe(
      "/users/one?tab=summary#top",
    );
    expect(textWithin(active, "route-name")).toBe("user");
    expect(textWithin(active, "route-param")).toBe("one");
    expect(textWithin(active, "route-prop")).toBe("one");
    expect(textWithin(active, "route-query")).toBe("summary");
    expect(textWithin(active, "route-hash")).toBe("#top");
    expect(textWithin(active, "route-meta")).toBe("people");
    expect(textWithin(active, "route-matched")).toBe("users,user");
    expect(textWithin(active, "options-route")).toBe(
      "/users/one?tab=summary#top",
    );

    await native.beginInteractive("push", "/users/two?tab=activity#details");
    await flushVue();

    expect(router.currentRoute.value.fullPath).toBe(
      "/users/one?tab=summary#top",
    );
    const preview = container.querySelector('[data-native-role="to"]')!;
    expect(textWithin(preview, "route-full-path")).toBe(
      "/users/two?tab=activity#details",
    );
    expect(textWithin(preview, "route-param")).toBe("two");
    expect(textWithin(preview, "route-prop")).toBe("two");
    expect(textWithin(preview, "route-query")).toBe("activity");
    expect(textWithin(preview, "route-hash")).toBe("#details");
    expect(textWithin(preview, "options-route")).toBe(
      "/users/two?tab=activity#details",
    );
    expect(textWithin(preview, "router-current-route")).toBe(
      "/users/one?tab=summary#top",
    );
    expect(
      teleportTarget.querySelector(
        '[data-route="/users/two?tab=activity#details"]',
      ),
    ).toMatchObject({
      dataset: {
        appValue: "provided-by-app",
        pageValue: "page:/users/two?tab=activity#details",
      },
    });

    await native.cancelInteractive();
    await flushVue();
    expect(container.querySelector('[data-native-role="to"]')).toBeNull();
    expect(
      teleportTarget.querySelector(
        '[data-route="/users/two?tab=activity#details"]',
      ),
    ).toBeNull();

    await native.push("/users/two?tab=activity#details", {
      presentation: "none",
    });
    await flushVue();
    const committed = container.querySelector('[data-native-role="active"]')!;
    expect(textWithin(committed, "route-full-path")).toBe(
      "/users/two?tab=activity#details",
    );
    expect(textWithin(committed, "options-route")).toBe(
      "/users/two?tab=activity#details",
    );
  });

  it("runs Options API and Composition API lifecycle hooks through updates and eviction", async () => {
    const fixtures = createCompatibilityFixtures();
    const { native } = await mountHarness(
      fixtures.routes,
      "/users/one?tab=summary",
    );
    const optionsPrefix = "options:/users/one?tab=summary:";
    const compositionPrefix = "composition:/users/one?tab=summary:";

    expectHookOrder(fixtures.events, optionsPrefix, [
      "beforeCreate",
      "created",
      "beforeMount",
      "mounted",
    ]);
    expectHookOrder(fixtures.events, compositionPrefix, [
      "beforeMount",
      "mounted",
    ]);
    expect(fixtures.events).toContain("native:/users/one?tab=summary:activate");
    expect(fixtures.events).toContain("native:/users/one?tab=summary:show");

    fixtures.state.revision += 1;
    await flushVue();
    expectHookOrder(fixtures.events, optionsPrefix, [
      "beforeUpdate",
      "updated",
    ]);
    expectHookOrder(fixtures.events, compositionPrefix, [
      "beforeUpdate",
      "updated",
    ]);

    await native.push("/other", { presentation: "none" });
    await flushVue();
    expect(fixtures.events).not.toContain(`${optionsPrefix}beforeUnmount`);
    expect(fixtures.events).toContain(
      "native:/users/one?tab=summary:deactivate",
    );
    expect(fixtures.events).toContain("native:/users/one?tab=summary:hide");
    expect(fixtures.events).toContain("native:/other:activate");
    expect(fixtures.events).toContain("native:/other:show");

    native.trimCache({ includePinned: true });
    await flushVue();
    expectHookOrder(fixtures.events, optionsPrefix, [
      "beforeUnmount",
      "unmounted",
    ]);
    expectHookOrder(fixtures.events, compositionPrefix, [
      "beforeUnmount",
      "unmounted",
    ]);
    expect(fixtures.events).toContain(
      "native:/users/one?tab=summary:evict:trimmed",
    );
  });

  it("preserves Vue KeepAlive activation and deactivation semantics", async () => {
    const fixtures = createCompatibilityFixtures();
    await mountHarness(fixtures.routes, "/users/one");

    expectHookOrder(fixtures.events, "keep:/users/one:a:", [
      "beforeMount",
      "mounted",
      "activated",
    ]);

    fixtures.state.kept = "b";
    await flushVue();
    expect(fixtures.events).toContain("keep:/users/one:a:deactivated");
    expectHookOrder(fixtures.events, "keep:/users/one:b:", [
      "beforeMount",
      "mounted",
      "activated",
    ]);

    fixtures.state.kept = "a";
    await flushVue();
    expect(fixtures.events).toContain("keep:/users/one:b:deactivated");
    expect(
      fixtures.events.filter(
        (event) => event === "keep:/users/one:a:activated",
      ),
    ).toHaveLength(2);
    expect(
      fixtures.events.filter((event) => event === "keep:/users/one:a:mounted"),
    ).toHaveLength(1);
  });

  it("supports the standard RouterView Transition and KeepAlive scoped-slot pattern", async () => {
    const fixtures = createCompatibilityFixtures();
    const WrappedRouterView = defineComponent({
      name: "WrappedRouterView",
      setup() {
        return () =>
          h(NativeRouterView, null, {
            default: ({
              Component: RoutedComponent,
            }: {
              Component: VNode | null;
            }) =>
              h(
                Transition,
                { css: false },
                {
                  default: () =>
                    h(KeepAlive, null, {
                      default: () => RoutedComponent,
                    }),
                },
              ),
          });
      },
    });
    const { container, native } = await mountHarness(
      fixtures.routes,
      "/users/one?tab=summary",
      WrappedRouterView,
    );

    expect(
      textWithin(
        container.querySelector('[data-native-role="active"]')!,
        "options-route",
      ),
    ).toBe("/users/one?tab=summary");

    await native.beginInteractive("push", "/users/two?tab=activity");
    await flushVue();
    const preview = container.querySelector('[data-native-role="to"]')!;
    expect(textWithin(preview, "route-full-path")).toBe(
      "/users/two?tab=activity",
    );
    expect(textWithin(preview, "options-route")).toBe(
      "/users/two?tab=activity",
    );

    await native.cancelInteractive();
  });

  it("runs JavaScript Transition enter and leave hooks", async () => {
    const fixtures = createCompatibilityFixtures();
    const { container } = await mountHarness(fixtures.routes, "/users/one");

    expect(
      container.querySelector('[data-testid="transition-child"]'),
    ).not.toBeNull();
    fixtures.state.transitionVisible = false;
    await flushVue();
    expect(
      container.querySelector('[data-testid="transition-child"]'),
    ).toBeNull();
    expectHookOrder(fixtures.events, "transition:/users/one:", [
      "beforeLeave",
      "leave",
      "afterLeave",
    ]);

    fixtures.state.transitionVisible = true;
    await flushVue();
    expect(
      container.querySelector('[data-testid="transition-child"]'),
    ).not.toBeNull();
    expectHookOrder(fixtures.events, "transition:/users/one:", [
      "beforeEnter",
      "enter",
      "afterEnter",
    ]);
  });

  it("keeps Teleport reactive, preserves injection, and removes teleported content on eviction", async () => {
    const fixtures = createCompatibilityFixtures();
    const { native, teleportTarget } = await mountHarness(
      fixtures.routes,
      "/users/one",
    );

    const initial = teleportTarget.querySelector<HTMLElement>(
      '[data-route="/users/one"]',
    )!;
    expect(initial.textContent).toBe("teleport revision 0");
    expect(initial.dataset.appValue).toBe("provided-by-app");
    expect(initial.dataset.pageValue).toBe("page:/users/one");

    fixtures.state.revision += 1;
    await flushVue();
    expect(initial.textContent).toBe("teleport revision 1");

    await native.push("/other", { presentation: "none" });
    await flushVue();
    expect(
      teleportTarget.querySelector('[data-route="/users/one"]'),
    ).not.toBeNull();
    expect(
      teleportTarget.querySelector('[data-route="/other"]'),
    ).not.toBeNull();

    native.trimCache({ includePinned: true });
    await flushVue();
    expect(
      teleportTarget.querySelector('[data-route="/users/one"]'),
    ).toBeNull();
    expect(
      teleportTarget.querySelector('[data-route="/other"]'),
    ).not.toBeNull();
  });

  it("renders Suspense fallback and resolved async content inside a native view", async () => {
    const fixtures = createCompatibilityFixtures();
    const { container } = await mountHarness(fixtures.routes, "/users/one");

    fixtures.state.suspenseVisible = true;
    await flushVue();
    expect(
      container.querySelector('[data-testid="suspense-fallback"]')?.textContent,
    ).toBe("loading");
    expect(
      container.querySelector('[data-testid="suspense-ready"]'),
    ).toBeNull();

    fixtures.resolveSuspense();
    await flushVue();
    expect(
      container.querySelector('[data-testid="suspense-fallback"]'),
    ).toBeNull();
    expect(
      container.querySelector('[data-testid="suspense-ready"]')?.textContent,
    ).toBe("ready");
  });
});
