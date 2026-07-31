import type {
  OriginAction,
  OriginChoreography,
  OriginEffect,
  OriginEffectSet,
  OriginHistoryMode,
  OriginNavigationIntent,
  OriginPlacement,
  OriginView,
} from "./types";

/**
 * Preserve type inference while declaring a custom choreography.
 *
 * The helper performs no runtime transformation. It gives custom routines a
 * named, documented construction point and validates their shape in TypeScript.
 *
 * @param choreography - Side-effect-free visual effect calculator and optional
 * release thresholds.
 * @returns The same choreography object.
 */
export function defineOriginChoreography(
  choreography: OriginChoreography,
): OriginChoreography {
  return choreography;
}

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

function isChoreography(
  value: OriginChoreography | object | undefined,
): value is OriginChoreography {
  return (
    value !== undefined &&
    "effects" in value &&
    typeof value.effects === "function"
  );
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
  return {
    target,
    choreography,
    placement: options.placement ?? "above",
    history: options.history ?? "push",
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
  choreographyOrOptions:
    OriginChoreography | OriginNavigationActionOptions = {},
  options: OriginNavigationActionOptions = {},
): OriginAction | OriginNavigationIntent {
  if (isChoreography(choreographyOrOptions)) {
    return originAction(target, choreographyOrOptions, {
      placement: options.placement ?? "above",
      history: "push",
    });
  }
  return {
    target,
    placement: choreographyOrOptions.placement ?? "above",
    history: "push",
  };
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
  choreographyOrOptions:
    OriginChoreography | OriginNavigationActionOptions = {},
  options: OriginNavigationActionOptions = {},
): OriginAction | OriginNavigationIntent {
  if (isChoreography(choreographyOrOptions)) {
    return originAction(target, choreographyOrOptions, {
      placement: options.placement ?? "above",
      history: "replace",
    });
  }
  return {
    target,
    placement: choreographyOrOptions.placement ?? "above",
    history: "replace",
  };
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
  choreographyOrOptions:
    OriginChoreography | OriginNavigationActionOptions = {},
  options: OriginNavigationActionOptions = {},
): OriginAction | OriginNavigationIntent {
  if (!isChoreography(choreographyOrOptions)) {
    return {
      placement: choreographyOrOptions.placement ?? "under",
      history: "back",
    };
  }
  return {
    choreography: choreographyOrOptions,
    placement: options.placement ?? "under",
    history: "back",
  };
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
  choreographyOrOptions: OriginChoreography | OriginPlacementActionOptions = {},
  options: OriginPlacementActionOptions = {},
): OriginAction | OriginNavigationIntent {
  if (isChoreography(choreographyOrOptions)) {
    return originAction(target, choreographyOrOptions, {
      placement: "above",
      history: options.history,
    });
  }
  return {
    target,
    placement: "above",
    history: choreographyOrOptions.history ?? "push",
  };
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
  choreographyOrOptions: OriginChoreography | OriginPlacementActionOptions = {},
  options: OriginPlacementActionOptions = {},
): OriginAction | OriginNavigationIntent {
  if (isChoreography(choreographyOrOptions)) {
    return originAction(target, choreographyOrOptions, {
      placement: "under",
      history: options.history,
    });
  }
  return {
    target,
    placement: "under",
    history: choreographyOrOptions.history ?? "push",
  };
}

const percent = (value: number) => `${(value * 100).toFixed(4)}%`;

/**
 * Native-style forward motion: the target enters above the source while the
 * source recedes slightly. These presets are examples; applications can
 * replace them with arbitrary `defineOriginChoreography()` callbacks.
 */
export const slideLeft = defineOriginChoreography({
  name: "slide-left",
  commitThreshold: 0.36,
  commitVelocity: 0.6,
  effects: ({ progress }): OriginEffectSet => ({
    source: {
      transform: `translate3d(${percent(progress * -0.24)}, 0, 0) scale(${1 - progress * 0.025})`,
      opacity: 1 - progress * 0.16,
    },
    target: {
      transform: `translate3d(${percent(1 - progress)}, 0, 0)`,
    },
  }),
});

/**
 * Back motion reveals the target underneath the source. This is merely a
 * visual routine; the {@link back} action selects retained-history behavior.
 */
export const slideRight = defineOriginChoreography({
  name: "slide-right",
  commitThreshold: 0.36,
  commitVelocity: 0.6,
  effects: ({ progress }): OriginEffectSet => ({
    source: {
      transform: `translate3d(${percent(progress)}, 0, 0)`,
    },
    target: {
      transform: `translate3d(${percent(-0.24 + progress * 0.24)}, 0, 0) scale(${0.975 + progress * 0.025})`,
      opacity: 0.84 + progress * 0.16,
    },
  }),
});

/**
 * Cross-fade preset that fades the source out while fading the target in.
 *
 * The default release thresholds from the scene are used.
 */
export const fade = defineOriginChoreography({
  name: "fade",
  effects: ({ progress }): OriginEffectSet => ({
    source: { opacity: 1 - progress },
    target: { opacity: progress },
  }),
});

/**
 * Normalize one contribution before the compositor combines it with effects
 * inherited from earlier origin frames.
 *
 * Most applications should return plain effects from a choreography and let
 * the scene call this function. It is exported for custom compositors and
 * diagnostics.
 *
 * @param effect - Optional effect to normalize.
 * @param fallbackLayer - Relative layer contribution added to `effect.layer`.
 * @returns A defined effect with a numeric layer.
 */
export function normalizedEffect(
  effect: OriginEffect | undefined,
  fallbackLayer = 0,
): OriginEffect {
  return {
    ...effect,
    layer: (effect?.layer ?? 0) + fallbackLayer,
  };
}
