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
 * - `resting`: committed, with its progress-`1` effects still connected
 *   because the choreography sets `persistAtRest`.
 * - `finished`: the graph rewrite or cancellation cleanup has completed.
 */
export type OriginOperationPhase =
  "preparing" | "interactive" | "settling" | "resting" | "finished";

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
   * Relative stacking contribution, added to the target's own: +1 when its
   * placement is `"above"` the origin, -1 when `"under"`.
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
   * How far a drag has gone past the ends of `progress`: negative when pulled
   * back beyond the start, positive beyond full progress, otherwise `0`. Use
   * it for rubber-banding or resistance; most choreographies ignore it.
   */
  overshoot: number;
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
   * How much of the way still to go a release must have covered to commit.
   *
   * Normally that is simply progress. A back that catches a push still
   * settling starts part-way (`startProgress`), and the threshold then applies
   * to the part that is left, so it stays reachable wherever the page is.
   *
   * @defaultValue `0.25`
   */
  readonly commitThreshold?: number;
  /**
   * Release velocity, in progress units per second, that commits a flick
   * regardless of progress. Velocity is normalized by the gesture host's
   * size, so `1` means one full host width (or height) per second.
   *
   * @defaultValue `0.2`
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
  /**
   * Whether `effects` reads `originRect` or `targetRect`.
   *
   * Measuring the target forces its style and layout synchronously right
   * after it mounts, inside the operation's first frame. Set `false` when the
   * effects only use progress and `viewport`: the scene then skips measuring
   * both hosts and leaves both rects `undefined`.
   *
   * @defaultValue `true`
   */
  readonly measure?: boolean;
  /**
   * Settling spring after release. A drawer, a sheet, and a full-page push
   * usually want different springs.
   */
  readonly spring?: OriginSpring;
}

/** Damped-spring settings for settling a released operation. */
export interface OriginSpring {
  /**
   * Pull toward the resting position. Higher settles faster.
   *
   * @defaultValue `280`
   */
  readonly stiffness?: number;
  /**
   * Resistance to motion. Lower overshoots and bounces.
   *
   * @defaultValue `30`
   */
  readonly damping?: number;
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
export const slideLeft = /* @__PURE__ */ defineOriginChoreography({
  name: "slide-left",
  measure: false,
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
export const slideRight = /* @__PURE__ */ defineOriginChoreography({
  name: "slide-right",
  measure: false,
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
export const fade = /* @__PURE__ */ defineOriginChoreography({
  name: "fade",
  measure: false,
  effects: ({ progress }) => ({
    source: { opacity: 1 - progress },
    target: { opacity: progress },
  }),
});

/** Options accepted by {@link reverseChoreography}. */
export interface ReverseChoreographyOptions {
  /**
   * Diagnostic name of the reversed routine.
   *
   * @defaultValue the original name suffixed with `-reverse`
   */
  name?: string;
}

/**
 * Derive the mirror image of a choreography: progress runs from 1 to 0 and the
 * source and target swap roles. Use it to build a back transition that retraces
 * a forward one exactly.
 *
 * Release thresholds, `measure`, and `spring` are read from the original on
 * every access, so a choreography whose fields are reactive getters stays
 * reactive when reversed. `persistAtRest` is not carried over because only a
 * push can rest connected.
 *
 * @param choreography - Forward routine to mirror.
 * @param options - Optional diagnostic name.
 * @returns A choreography whose frame at progress `p` equals the original's at
 * `1 - p` with source and target exchanged.
 *
 * @example
 * ```ts
 * const sheetDown = reverseChoreography(sheetUp);
 * origin.perform(back(sheetDown));
 * ```
 */
export function reverseChoreography(
  choreography: OriginChoreography,
  options: ReverseChoreographyOptions = {},
): OriginChoreography {
  return {
    get name() {
      return (
        options.name ??
        (choreography.name ? `${choreography.name}-reverse` : undefined)
      );
    },
    get commitThreshold() {
      return choreography.commitThreshold;
    },
    get commitVelocity() {
      return choreography.commitVelocity;
    },
    get measure() {
      return choreography.measure;
    },
    get spring() {
      return choreography.spring;
    },
    effects(context): OriginEffectSet {
      const effects = choreography.effects({
        ...context,
        progress: 1 - context.progress,
        overshoot: -context.overshoot,
        velocity: -context.velocity,
        originRect: context.targetRect,
        targetRect: context.originRect,
      });
      return {
        frame: effects.frame,
        source: effects.target,
        target: effects.source,
      };
    },
  };
}
