import type { OriginChoreography } from "../choreography/types";
import type { OriginView } from "../view/types";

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
