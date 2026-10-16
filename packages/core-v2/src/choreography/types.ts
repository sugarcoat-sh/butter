import type { CSSProperties } from "vue";
import type { OriginRect } from "../shared/geometry";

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
