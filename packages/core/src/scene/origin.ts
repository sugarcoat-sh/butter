import { computed, inject, type ComputedRef, type InjectionKey } from "vue";
import type { OriginAction, OriginView } from "../navigation";
import { OriginSceneError } from "./graph";
import type {
  OriginContext,
  OriginOperationHandle,
  OriginScene,
} from "./types";

/*
 * Node-scoped access: how a component inside a scene reaches the node that
 * contains it.
 */

/**
 * Injection payload provided by each stable scene-node host.
 *
 * @internal
 */
export interface OriginNodeScope {
  /** Scene containing the node. */
  readonly scene: OriginScene;
  /** Unique key of the mounted node. */
  readonly nodeKey: string;
}

const falseIfBusy = (error: unknown): false => {
  if (
    error instanceof OriginSceneError &&
    (error.code === "origin-busy" || error.code === "target-busy")
  )
    return false;
  throw error;
};

/** Node-scoped controls returned by {@link useOrigin}. */
export interface UseOrigin {
  /** Key of the mounted node containing the calling component. */
  readonly nodeKey: string;
  /** Scene containing the calling component. */
  readonly scene: OriginScene;
  /** Reactive context for the calling component's scene node. */
  readonly context: ComputedRef<OriginContext>;
  /** Reactive shorthand for `context.value.view`. */
  readonly view: ComputedRef<OriginView>;
  /** Reactive shorthand for `context.value.previous`. */
  readonly previous: ComputedRef<OriginView | undefined>;
  /** Reactive shorthand for `context.value.canGoBack`. */
  readonly canGoBack: ComputedRef<boolean>;
  /** Begin an interactively controlled operation from this component. */
  begin(action: OriginAction): Promise<OriginOperationHandle>;
  /** Programmatically create and commit a target from this component. */
  perform(action: OriginAction): Promise<boolean>;
  /**
   * {@link perform} for taps: resolves with `false` when the scene is still
   * busy with an earlier operation (`origin-busy` or `target-busy`), so a
   * second tap does nothing. Every other error still rejects.
   */
  tryPerform(action: OriginAction): Promise<boolean>;
}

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
 *   return origin.tryPerform(
 *     forward(originView(ProfileView), slideLeft),
 *   );
 * }
 * ```
 */
export function useOrigin(): UseOrigin {
  const scope = inject(originNodeScopeKey);
  if (!scope)
    throw new OriginSceneError(
      "outside-scene",
      "useOrigin() must be called inside an <OriginScene> view.",
    );

  const { scene, nodeKey } = scope;
  const context = computed(() => scene.contextFor(nodeKey));

  return {
    nodeKey,
    scene,
    context,
    view: computed(() => context.value.view),
    previous: computed(() => context.value.previous),
    canGoBack: computed(() => context.value.canGoBack),
    begin: (action) => scene.begin(nodeKey, action),
    perform: (action) => scene.perform(nodeKey, action),
    tryPerform: (action) => scene.perform(nodeKey, action).catch(falseIfBusy),
  };
}
