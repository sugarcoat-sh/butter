import type { CSSProperties } from "vue";
import { clamp01, type OriginRect } from "./shared";

/*
 * Choreographies: the visual side of an operation. A choreography computes
 * effects from operation progress; `composeEffects` collapses the effects
 * applied to one node into its inline style. Nothing here knows about history.
 */

/**
 * The lifecycle phase of an operation edge.
 *
 * - `preparing`: the target has been added and Vue is mounting it.
 * - `interactive`: progress may be controlled by a gesture or application.
 * - `settling`: the commit/cancel decision is fixed and the spring is running.
 * - `finished`: the graph rewrite or cancellation cleanup has completed.
 */
export type OriginOperationPhase =
  "preparing" | "interactive" | "settling" | "finished";

/**
 * The outcome selected for an operation.
 *
 * Intent remains `undecided` until `finish()` is called. It becomes final
 * before the settling animation completes, allowing the retained target to
 * originate its own operation immediately.
 */
export type OriginOperationIntent = "undecided" | "commit" | "cancel";

/**
 * One composable contribution to a scene node's final visual style.
 *
 * Transforms are concatenated in origin-to-descendant order and opacity values
 * are multiplied. This lets X→Y and Y→Z affect Y simultaneously without either
 * routine replacing the other routine's CSS transform.
 */
export interface OriginEffect {
  /**
   * A CSS transform contribution. Transform strings from inherited and local
   * origin frames are concatenated rather than replacing one another.
   */
  transform?: string;
  /**
   * An opacity contribution between `0` and `1`. Contributions from multiple
   * frames are multiplied and the final value is clamped.
   */
  opacity?: number;
  /**
   * Relative stacking contribution. `above()` defaults the target to +1 and
   * `under()` defaults it to -1.
   */
  layer?: number;
  /**
   * Escape hatch for non-geometric effects such as filter, clipPath, or
   * borderRadius. Later/local effects override inherited properties.
   */
  style?: CSSProperties;
}

/**
 * Independent visual contributions calculated for one operation edge.
 *
 * Any omitted contribution is treated as an identity effect.
 */
export interface OriginEffectSet {
  /**
   * Applied to both source and target. This is useful for moving an entire
   * origin-relative coordinate frame.
   */
  frame?: OriginEffect;
  /** Applied to the component that initiated this operation. */
  source?: OriginEffect;
  /** Applied to the component created by this operation and its descendants. */
  target?: OriginEffect;
}

/** Values supplied whenever a choreography calculates its visual effects. */
export interface OriginChoreographyContext {
  /** Normalized operation progress, clamped to the inclusive range `0..1`. */
  progress: number;
  /**
   * Normalized progress units per second. Positive velocity moves toward
   * commit; negative velocity moves back toward cancellation.
   */
  velocity: number;
  /** Current lifecycle phase of the operation. */
  phase: OriginOperationPhase;
  /** Commit/cancel outcome, if release has already selected one. */
  intent: OriginOperationIntent;
  /** Origin host bounds captured immediately before the target mounts. */
  originRect?: OriginRect;
  /** Target host bounds measured after Vue mounts the target. */
  targetRect?: OriginRect;
  /** Scene-container bounds, or the browser viewport when no container exists. */
  viewport: OriginRect;
}

/**
 * A choreography describes visual relationships only. Component creation,
 * history, and cleanup are performed by the scene operation that uses it.
 */
export interface OriginChoreography {
  /** Optional diagnostic name surfaced by scene inspectors and devtools. */
  readonly name?: string;
  /**
   * Calculate source, target, and shared-frame contributions for the current
   * operation state. This function should be deterministic and side-effect
   * free because it can run many times per animation frame.
   */
  effects(context: OriginChoreographyContext): OriginEffectSet;
  /**
   * Gesture progress required to retain the target after release.
   *
   * @defaultValue `0.36`
   */
  readonly commitThreshold?: number;
  /**
   * Reserved: normalized positive release velocity intended to commit a
   * deliberate flick.
   *
   * The scene currently commits any release whose velocity is at least `0.3`,
   * regardless of this value. See `FLICK_COMMIT_VELOCITY` in the scene module.
   */
  readonly commitVelocity?: number;
  /**
   * Keep this choreography's progress-`1` effects connected after a committed
   * push instead of collapsing the edge and hiding its source.
   *
   * This is intended for partial presentations such as drawers and inspectors
   * where part of the retained source remains visible beside the target. The
   * source remains mounted, visible, and inert. A back operation temporarily
   * suspends the resting edge; cancelling back restores it.
   *
   * Only retained-history `push` actions support connected resting effects.
   *
   * @defaultValue `false`
   */
  readonly persistAtRest?: boolean;
}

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

/** Distinguish a choreography from a plain options object. */
export const isChoreography = (value: unknown): value is OriginChoreography => {
  return (
    typeof value === "object" &&
    value !== null &&
    "effects" in value &&
    typeof value.effects === "function"
  );
};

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

/** Whether a transform contributes anything to a composed transform list. */
function isComposable(transform: unknown): transform is string {
  return (
    typeof transform === "string" && transform !== "" && transform !== "none"
  );
}

/** Result of collapsing an ordered list of effects into one style. */
export interface ComposedEffects {
  /** Merged style with the composed `transform` and `opacity` applied. */
  readonly style: CSSProperties;
  /** Sum of every effect's relative layer contribution. */
  readonly layer: number;
}

/**
 * Collapse independent effect layers, ordered from the outermost inherited
 * frame to the most local one, into a single style.
 *
 * Transforms are concatenated and opacities multiplied, including `transform`
 * and numeric `opacity` supplied through `effect.style`. Every other `style`
 * property uses local-last precedence over `base` and earlier effects.
 */
export const composeEffects = (
  effects: readonly OriginEffect[],
  base: CSSProperties = {},
): ComposedEffects => {
  const style: CSSProperties = { ...base };
  const transforms: string[] = [];
  let opacity = 1;
  let layer = 0;

  for (const effect of effects) {
    if (isComposable(effect.transform)) transforms.push(effect.transform);
    if (effect.opacity !== undefined) opacity *= effect.opacity;
    layer += effect.layer ?? 0;

    if (effect.style) {
      Object.assign(style, effect.style);
      if (isComposable(effect.style.transform))
        transforms.push(effect.style.transform);
      if (effect.style.opacity !== undefined) {
        const styleOpacity = Number(effect.style.opacity);
        if (Number.isFinite(styleOpacity)) opacity *= styleOpacity;
      }
    }
  }

  // Assign the composed properties last so no single effect's `style` can
  // replace transform work inherited from other frames.
  style.transform = transforms.length ? transforms.join(" ") : "none";
  style.opacity = String(clamp01(opacity));
  return { style, layer };
};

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
  effects: ({ progress }) => ({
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
 * visual routine; the `back()` action selects retained-history behavior.
 */
export const slideRight = defineOriginChoreography({
  name: "slide-right",
  commitThreshold: 0.36,
  commitVelocity: 0.6,
  effects: ({ progress }) => ({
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
  effects: ({ progress }) => ({
    source: { opacity: 1 - progress },
    target: { opacity: progress },
  }),
});
