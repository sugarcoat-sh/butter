import { isAtScrollEdge, scrollerElement, withinEdge } from "./geometry";
import type {
  OriginGestureCompletionPredicate,
  OriginGestureDistance,
  OriginGestureEdge,
  OriginGestureScroller,
  OriginGestureStartPredicate,
} from "./types";

/*
 * Composable `.from.when()` predicates. Each returns a start predicate, so
 * they combine with anyOf() and allOf():
 *
 *   gesture.from
 *     .when(anyOf(startedIn(".handle"), nearEdge("top", 48)))
 *     .to.down()
 */

/** Admit pointer-down on an element matching `selector`, or inside one. */
export const startedIn =
  (selector: string): OriginGestureStartPredicate =>
  ({ event }) =>
    event.target instanceof Element && event.target.closest(selector) !== null;

/** Admit pointer-down within `distance` of one side of the gesture host. */
export const nearEdge =
  (
    edge: OriginGestureEdge,
    distance: OriginGestureDistance,
  ): OriginGestureStartPredicate =>
  ({ host, bounds, point }) =>
    withinEdge(edge, distance, host, bounds, point);

/**
 * Admit pointer-down while `scroller` is scrolled all the way to `edge`.
 * A scroller that is missing (not yet mounted) counts as at the edge.
 *
 * `.from.when()` gestures take their whole axis from native scrolling. For a
 * gesture along the scroller's own axis, use `.from.scrollEdge()`.
 */
export const atScrollEdge =
  (
    scroller: OriginGestureScroller,
    edge: OriginGestureEdge,
  ): OriginGestureStartPredicate =>
  ({ host }) =>
    isAtScrollEdge(scrollerElement(scroller, host), edge);

/**
 * Pass when any of `predicates` does. Combines start predicates for
 * `.from.when()` and release predicates for `.complete()` alike.
 */
export const anyOf =
  <Context>(...predicates: ((context: Context) => boolean)[]) =>
  (context: Context): boolean =>
    predicates.some((predicate) => predicate(context));

/**
 * Pass only when all of `predicates` do. Combines start predicates for
 * `.from.when()` and release predicates for `.complete()` alike.
 */
export const allOf =
  <Context>(...predicates: ((context: Context) => boolean)[]) =>
  (context: Context): boolean =>
    predicates.every((predicate) => predicate(context));

/*
 * Composable `.complete()` predicates. Combine them with anyOf() and allOf():
 *
 *   gesture.to.right().complete(anyOf(progress(40), velocity(50)))
 */

/**
 * Release criterion: commit once the gesture has covered at least `percent`
 * of the host along its direction (0–100), or of what was left of the
 * transition when the gesture caught a moving page.
 */
export const progress =
  (percent: number): OriginGestureCompletionPredicate =>
  (context) =>
    context.progress >= percent / 100;

/**
 * Release criterion: commit when the pointer is moving towards completion at
 * `percentPerSecond` of the host size per second or faster, i.e. a flick.
 * Moving back towards the start never satisfies it.
 *
 * `.complete()` replaces the default release rule, so combine it with
 * {@link progress} to keep slow, long drags committing:
 * `.complete(anyOf(progress(40), velocity(50)))`.
 */
export const velocity =
  (percentPerSecond: number): OriginGestureCompletionPredicate =>
  (context) =>
    context.velocity >= percentPerSecond / 100;
