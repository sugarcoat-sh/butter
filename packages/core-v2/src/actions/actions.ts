import { isChoreography } from "../choreography/define";
import type { OriginChoreography } from "../choreography/types";
import type { OriginView } from "../view/types";
import type {
  OriginAction,
  OriginActionOptions,
  OriginHistoryMode,
  OriginNavigationActionOptions,
  OriginNavigationIntent,
  OriginPlacement,
  OriginPlacementActionOptions,
} from "./types";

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
