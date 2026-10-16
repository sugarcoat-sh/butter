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

let viewSequence = 0;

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
    key: options.key ?? `${name ?? "view"}-${++viewSequence}`,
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
  /** Target stacking relationship while the gesture operation is visible. */
  readonly placement?: OriginPlacement;
  /** Retained-history mutation performed if the gesture commits. */
  readonly history: OriginHistoryMode;
}

/** A complete request to create and animate a target view from an origin. */
export interface OriginAction {
  /**
   * Recipe for a newly created push or replacement target. A back action omits
   * this because the scene resolves its already-mounted previous entry.
   */
  readonly target?: OriginView;
  /** Visual relationship applied to the source, target, and shared frame. */
  readonly choreography: OriginChoreography;
  /**
   * Target stacking relationship during the operation.
   *
   * @defaultValue `"above"`
   */
  readonly placement?: OriginPlacement;
  /**
   * History mutation applied to the target recipe.
   *
   * @defaultValue `"push"`
   */
  readonly history?: OriginHistoryMode;
}

/**
 * Values accepted from gesture action factories.
 *
 * Returning `null` or `undefined` declines the recognized gesture. A promise
 * allows lazy target resolution; stale results are discarded after release or
 * cancellation.
 */
export type MaybeOriginAction =
  OriginAction | null | undefined | Promise<OriginAction | null | undefined>;

/** Options accepted by {@link originAction}. */
export interface OriginActionOptions {
  /**
   * Target stacking relationship during the operation.
   *
   * @defaultValue `"above"`
   */
  placement?: OriginPlacement;
  /**
   * History mutation assigned to the created target node.
   *
   * @defaultValue `"push"`
   */
  history?: OriginHistoryMode;
}

/** History options shared by the {@link above} and {@link under} helpers. */
export interface OriginPlacementActionOptions {
  /**
   * History mutation assigned to the created target node.
   *
   * @defaultValue `"push"`
   */
  history?: OriginHistoryMode;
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

interface HelperArguments<Options> {
  readonly choreography?: OriginChoreography;
  readonly options: Options;
}

function helperArguments<Options extends object>(
  choreographyOrOptions: OriginChoreography | Options | undefined,
  options: Options | undefined,
): HelperArguments<Partial<Options>> {
  return isChoreography(choreographyOrOptions)
    ? { choreography: choreographyOrOptions, options: options ?? {} }
    : { options: choreographyOrOptions ?? {} };
}

function navigation(
  target: OriginView | undefined,
  placement: OriginPlacement,
  history: OriginHistoryMode,
): OriginNavigationIntent {
  return { target, placement, history };
}

/** Back navigation resolves its target at execution time, so it has none. */
function targetlessNavigation(
  placement: OriginPlacement,
  history: OriginHistoryMode,
): OriginNavigationIntent {
  return { placement, history };
}

/** Pair a navigation intent with choreography, or return it unchanged. */
function materialize(
  intent: OriginNavigationIntent,
  choreography: OriginChoreography | undefined,
): OriginNavigationIntent | OriginAction {
  if (!choreography) return intent;
  const { placement, history } = intent;
  return "target" in intent
    ? { target: intent.target, choreography, placement, history }
    : { choreography, placement, history };
}

/**
 * Create the scene mutation invoked by a click, gesture, hardware command, or
 * any other application event. `above` and `under` affect stacking only; they
 * do not imply a universal navigation direction.
 *
 * @param target - View recipe to create.
 * @param choreography - Visual routine controlling the operation.
 * @param options - Stacking and history behavior.
 * @returns An action that can be passed to `begin()`, `perform()`, or returned
 * from a gesture action factory.
 */
export function originAction(
  target: OriginView,
  choreography: OriginChoreography,
  options: OriginActionOptions = {},
): OriginAction {
  return materialize(
    navigation(target, options.placement ?? "above", options.history ?? "push"),
    choreography,
  ) as OriginAction;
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
  const { choreography, options } = helperArguments(
    choreographyOrOptions,
    maybeOptions,
  );
  return materialize(
    navigation(target, options.placement ?? "above", "push"),
    choreography,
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
  const { choreography, options } = helperArguments(
    choreographyOrOptions,
    maybeOptions,
  );
  return materialize(
    navigation(target, options.placement ?? "above", "replace"),
    choreography,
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
  const { choreography, options } = helperArguments(
    choreographyOrOptions,
    maybeOptions,
  );
  return materialize(
    targetlessNavigation(options.placement ?? "under", "back"),
    choreography,
  );
}

/**
 * Create an intent or action whose target is stacked above its origin.
 *
 * This helper controls stacking, not movement direction. The supplied
 * choreography may move either component however the application chooses.
 * Omitting choreography produces an intent for gesture `.navigate()`.
 *
 * @param target - View recipe to create.
 * @param choreography - Visual routine controlling the operation.
 * @param options - Optional history behavior.
 */
export function above(
  target: OriginView,
  options?: OriginPlacementActionOptions,
): OriginNavigationIntent;
export function above(
  target: OriginView,
  choreography: OriginChoreography,
  options?: OriginPlacementActionOptions,
): OriginAction;
export function above(
  target: OriginView,
  choreographyOrOptions?: OriginChoreography | OriginPlacementActionOptions,
  maybeOptions?: OriginPlacementActionOptions,
): OriginAction | OriginNavigationIntent {
  const { choreography, options } = helperArguments(
    choreographyOrOptions,
    maybeOptions,
  );
  return materialize(
    navigation(target, "above", options.history ?? "push"),
    choreography,
  );
}

/**
 * Create an intent or action whose target is stacked underneath its origin.
 *
 * Commonly used for custom reveal effects, but it has no implicit history
 * meaning. Prefer {@link back} for retained-history navigation. Omitting
 * choreography produces an intent for gesture `.navigate()`.
 *
 * @param target - View recipe to create underneath the origin.
 * @param choreography - Visual routine controlling the operation.
 * @param options - Optional history behavior.
 */
export function under(
  target: OriginView,
  options?: OriginPlacementActionOptions,
): OriginNavigationIntent;
export function under(
  target: OriginView,
  choreography: OriginChoreography,
  options?: OriginPlacementActionOptions,
): OriginAction;
export function under(
  target: OriginView,
  choreographyOrOptions?: OriginChoreography | OriginPlacementActionOptions,
  maybeOptions?: OriginPlacementActionOptions,
): OriginAction | OriginNavigationIntent {
  const { choreography, options } = helperArguments(
    choreographyOrOptions,
    maybeOptions,
  );
  return materialize(
    navigation(target, "under", options.history ?? "push"),
    choreography,
  );
}
