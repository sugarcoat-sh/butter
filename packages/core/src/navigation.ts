import { markRaw, type Component } from "vue";
import { isChoreography, type OriginChoreography } from "./choreography";

/*
 * Navigation vocabulary: view recipes (what to mount) and the intents and
 * actions (how history changes) that operations execute.
 */

/** Props accepted by a Vue component definition. */
export type PropsOf<T> = T extends abstract new (...args: any[]) => {
  $props: infer P;
}
  ? P
  : T extends (props: infer P, ...args: any[]) => any
    ? P
    : never;

/**
 * A view is a recipe for creating a Vue component, not a mounted instance.
 *
 * Forward navigation uses the recipe to create a mounted history entry. That
 * instance remains mounted until a committed back operation pops it.
 *
 * @typeParam T - The component mounted by the recipe.
 */
export interface OriginView<T extends Component = Component> {
  /** The Vue component definition that will be mounted for this recipe. */
  readonly component: T;
  /** Props passed to the component when the recipe is mounted. */
  readonly props?: Readonly<PropsOf<T>>;
  /**
   * A developer-facing recipe identity used in diagnostics and as the prefix
   * of generated scene-node keys. It does not make Vue reuse an instance.
   */
  readonly key?: string;
  /** A human-readable label used by diagnostics and DOM data attributes. */
  readonly name?: string;
}

/** Optional developer-facing metadata for an {@link OriginView} recipe. */
export interface OriginViewOptions {
  /**
   * Stable recipe identity used in diagnostics and generated node-key prefixes.
   * It does not preserve or reuse a mounted Vue component instance.
   */
  key?: string;
  /** Human-readable label used by inspectors and DOM data attributes. */
  name?: string;
}

function componentName(component: Component): string | undefined {
  return typeof component === "object" && "name" in component
    ? String(component.name)
    : undefined;
}

/**
 * Turn a component and props into a lightweight, reusable view recipe.
 *
 * Components are marked raw so Vue never attempts to proxy their definitions
 * when recipes are placed in reactive scene/history structures.
 *
 * @param component - Vue component definition to mount.
 * @param props - Props captured by the recipe.
 * @param options - Optional recipe identity and diagnostic name.
 * @returns An immutable, reusable component recipe. It is not a Vue instance.
 *
 * @example
 * ```ts
 * const profile = originView(
 *   ProfileView,
 *   { userId: "42" },
 *   { key: "profile-42", name: "Profile" },
 * );
 * ```
 */
export function originView<T extends Component = Component>(
  component: T,
  props?: PropsOf<T>,
  options: OriginViewOptions = {},
): OriginView<T> {
  const name = options.name ?? componentName(component);
  return markRaw({
    component: markRaw(component),
    props,
    key: options.key ?? name ?? "view",
    name,
  });
}

/**
 * Controls how an operation participates in retained instance history.
 *
 * - `push`: create a target whose previous entry is the mounted origin.
 * - `replace`: create a target that inherits the origin's previous entry, then
 *   remove the origin on commit.
 * - `back`: reuse the mounted previous entry and pop the origin on commit.
 */
export type OriginHistoryMode = "push" | "replace" | "back";

/**
 * The target's stacking relationship to its origin while an operation exists.
 */
export type OriginPlacement = "above" | "under";

/**
 * A scene mutation without visual choreography.
 *
 * Gesture builders keep navigation intent separate from animation so the same
 * destination can be paired with different component-local interactions.
 * Calling `.animate()` materializes this intent as an {@link OriginAction}.
 */
export interface OriginNavigationIntent {
  /**
   * Recipe for a newly created push or replacement target. Back navigation
   * omits this because the scene resolves the retained previous instance.
   */
  readonly target?: OriginView;
  /**
   * Target stacking relationship while the operation is visible.
   *
   * @defaultValue `"above"`
   */
  readonly placement?: OriginPlacement;
  /**
   * Retained-history mutation performed if the operation commits.
   *
   * @defaultValue `"push"`
   */
  readonly history?: OriginHistoryMode;
}

/** A complete request to create and animate a target view from an origin. */
export interface OriginAction extends OriginNavigationIntent {
  /** Visual relationship applied to the source, target, and shared frame. */
  readonly choreography: OriginChoreography;
}

/** Stacking options accepted by retained-history navigation helpers. */
export interface OriginNavigationActionOptions {
  /**
   * Target stacking relationship during the operation.
   *
   * @defaultValue `"above"` for {@link forward} and {@link replace}, `"under"`
   * for {@link back}
   */
  placement?: OriginPlacement;
}

/*
 * Every helper accepts either `(…, options?)`, producing an animation-free
 * navigation intent for gesture `.navigate()`, or `(…, choreography,
 * options?)`, producing a complete action for `begin()`/`perform()`.
 */

/** Shared by every helper: `defaults`, plus whatever the caller supplied. */
function build(
  defaults: OriginNavigationIntent,
  choreographyOrOptions?: OriginChoreography | OriginNavigationActionOptions,
  maybeOptions?: OriginNavigationActionOptions,
): OriginNavigationIntent | OriginAction {
  const complete = isChoreography(choreographyOrOptions);
  const options = complete ? maybeOptions : choreographyOrOptions;
  return {
    ...defaults,
    ...(options?.placement && { placement: options.placement }),
    ...(complete && { choreography: choreographyOrOptions }),
  };
}

/**
 * Create a retained-history push intent or complete action.
 *
 * Committing the action parks its origin instance and leaves it mounted until
 * a later committed {@link back} action pops the new entry. Omit choreography
 * when declaring `.navigate()` inside a gesture builder; provide choreography
 * when passing the result directly to `begin()` or `perform()`.
 *
 * @param target - View recipe created if the push commits.
 * @param options - Stacking options for an animation-free navigation intent.
 * @returns An animation-free intent for use with a gesture builder.
 */
export function forward(
  target: OriginView,
  options?: OriginNavigationActionOptions,
): OriginNavigationIntent;
export function forward(
  target: OriginView,
  choreography: OriginChoreography,
  options?: OriginNavigationActionOptions,
): OriginAction;
export function forward(
  target: OriginView,
  choreographyOrOptions?: OriginChoreography | OriginNavigationActionOptions,
  maybeOptions?: OriginNavigationActionOptions,
): OriginAction | OriginNavigationIntent {
  return build(
    { target, placement: "above", history: "push" },
    choreographyOrOptions,
    maybeOptions,
  );
}

/**
 * Create a retained-history replacement intent or complete action.
 *
 * The target inherits the origin's previous mounted entry instead of retaining
 * the origin itself. A commit unmounts the origin and activates the target, so
 * a later {@link back} skips the replaced entry. A cancellation removes the
 * proposed target and restores the origin unchanged.
 *
 * Omit choreography when declaring `.navigate()` inside a gesture builder;
 * provide choreography when passing the result directly to `begin()` or
 * `perform()`.
 *
 * @param target - View recipe created for the replacement.
 * @param options - Stacking options for an animation-free navigation intent.
 * @returns An animation-free replacement intent for use with a gesture builder.
 */
export function replace(
  target: OriginView,
  options?: OriginNavigationActionOptions,
): OriginNavigationIntent;
export function replace(
  target: OriginView,
  choreography: OriginChoreography,
  options?: OriginNavigationActionOptions,
): OriginAction;
export function replace(
  target: OriginView,
  choreographyOrOptions?: OriginChoreography | OriginNavigationActionOptions,
  maybeOptions?: OriginNavigationActionOptions,
): OriginAction | OriginNavigationIntent {
  return build(
    { target, placement: "above", history: "replace" },
    choreographyOrOptions,
    maybeOptions,
  );
}

/**
 * Create a retained-history back intent or complete action.
 *
 * The action intentionally has no target recipe. At execution time the scene
 * resolves the origin's mounted `previousNodeKey`, reveals that exact instance,
 * and removes the current instance only if the operation commits. Omit
 * choreography inside gesture `.navigate()`; provide it for a programmatic
 * action.
 *
 * @param options - Stacking options for an animation-free navigation intent.
 * @returns An animation-free back intent for use with a gesture builder.
 */
export function back(
  options?: OriginNavigationActionOptions,
): OriginNavigationIntent;
export function back(
  choreography: OriginChoreography,
  options?: OriginNavigationActionOptions,
): OriginAction;
export function back(
  choreographyOrOptions?: OriginChoreography | OriginNavigationActionOptions,
  maybeOptions?: OriginNavigationActionOptions,
): OriginAction | OriginNavigationIntent {
  return build(
    { placement: "under", history: "back" },
    choreographyOrOptions,
    maybeOptions,
  );
}
