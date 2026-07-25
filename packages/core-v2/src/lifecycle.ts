import { computed, inject, type InjectionKey } from "vue";
import type { OriginNodeScope, UseOrigin } from "./types";

/**
 * Injection key used by the internal scene-node host to establish origin
 * ownership for descendant components.
 *
 * Application code normally calls {@link useOrigin} instead of injecting this
 * key directly.
 *
 * @internal
 */
export const originNodeScopeKey: InjectionKey<OriginNodeScope> =
  Symbol("origin-node-scope");

/**
 * Access the scene from the component that owns an interaction declaration.
 *
 * There is deliberately no `activeView`: the injected node is the origin
 * because this component is where the event or application action occurred.
 *
 * @returns Node-scoped scene state and operation controls.
 * @throws If called outside a component rendered by `OriginScene`.
 *
 * @example
 * ```ts
 * const origin = useOrigin();
 *
 * function openProfile() {
 *   return origin.perform(
 *     forward(originView(ProfileView), slideLeft),
 *   );
 * }
 * ```
 */
export function useOrigin(): UseOrigin {
  const scope = inject(originNodeScopeKey);
  if (!scope)
    throw new Error("useOrigin() must be called inside an <OriginScene> view.");

  const context = computed(() => scope.scene.contextFor(scope.nodeKey));

  return {
    nodeKey: scope.nodeKey,
    scene: scope.scene,
    context,
    view: computed(() => context.value.view),
    previous: computed(() => context.value.previous),
    canGoBack: computed(() => context.value.canGoBack),
    begin: (action) => scope.scene.begin(scope.nodeKey, action),
    perform: (action) => scope.scene.perform(scope.nodeKey, action),
  };
}
