import type { OriginChoreography } from "../choreography/types";
import type {
  OriginGestureBuilder,
  OriginGestureCompletionPredicate,
  OriginGestureDefinition,
  OriginGestureDirectedBuilder,
  OriginGestureDirection,
  OriginGestureDirectionOptions,
  OriginGestureDistance,
  OriginGestureEdge,
  OriginGestureFromBuilder,
  OriginGestureFromSelection,
  OriginGestureNavigationBuilder,
  OriginGestureNavigationFactory,
  OriginGestureStart,
  OriginGestureStartPredicate,
  OriginGestureToBuilder,
} from "./types";

/*
 * Immutable fluent builder. Each stage is a frozen object closing over the
 * choices made so far; the final `.animate()` produces a frozen definition.
 *
 *   gesture[.from.<start>].to.<direction>()[.complete()].navigate().animate()
 */

function navigationStage(
  start: OriginGestureStart,
  direction: OriginGestureDirection,
  recognition: Readonly<OriginGestureDirectionOptions>,
  completion: OriginGestureCompletionPredicate | undefined,
) {
  return (
    navigation: OriginGestureNavigationFactory,
  ): OriginGestureNavigationBuilder =>
    Object.freeze({
      animate: (choreography: OriginChoreography): OriginGestureDefinition =>
        Object.freeze({
          kind: "origin-gesture-definition",
          start,
          direction,
          recognition,
          completion,
          navigation,
          choreography,
        }),
    });
}

function directedStage(
  start: OriginGestureStart,
  direction: OriginGestureDirection,
  options: OriginGestureDirectionOptions = {},
): OriginGestureDirectedBuilder {
  const recognition = Object.freeze({ ...options });
  return Object.freeze({
    complete: (completion: OriginGestureCompletionPredicate) =>
      Object.freeze({
        navigate: navigationStage(start, direction, recognition, completion),
      }),
    navigate: navigationStage(start, direction, recognition, undefined),
  });
}

function toStage(start: OriginGestureStart): OriginGestureToBuilder {
  const direct =
    (direction: OriginGestureDirection) =>
    (options?: OriginGestureDirectionOptions) =>
      directedStage(start, direction, options);
  return Object.freeze({
    left: direct("left"),
    right: direct("right"),
    up: direct("up"),
    down: direct("down"),
  });
}

function fromStage(start: OriginGestureStart): OriginGestureFromSelection {
  return Object.freeze({ to: toStage(Object.freeze(start)) });
}

const fromEdge =
  (edge: OriginGestureEdge) => (distance: OriginGestureDistance) =>
    fromStage({ kind: "edge", edge, distance });

const fromBuilder: OriginGestureFromBuilder = Object.freeze({
  left: fromEdge("left"),
  right: fromEdge("right"),
  top: fromEdge("top"),
  bottom: fromEdge("bottom"),
  anywhere: () => fromStage({ kind: "anywhere" }),
  when: (predicate: OriginGestureStartPredicate) =>
    fromStage({ kind: "when", predicate }),
});

/**
 * Root of the immutable gesture builder.
 *
 * `.from` is optional. Starting at `.to` admits pointer-down anywhere on the
 * bound host, exactly like `.from.anywhere().to`.
 *
 * @example Anywhere-to-right back gesture
 * ```ts
 * const swipeBack = gesture
 *   .to.right()
 *   .navigate((context) => context.canGoBack ? back() : null)
 *   .animate(slideRight);
 * ```
 *
 * @example Predicate-gated gesture with custom completion
 * ```ts
 * const openPanel = gesture
 *   .from.when(({ point, bounds }) => point.localX <= bounds.width * 0.08)
 *   .to.down()
 *   .complete(({ progress, velocity }) => progress > 0.5 || velocity > 1)
 *   .navigate(() => above(originView(PanelView)))
 *   .animate(dropPanel);
 * ```
 */
export const gesture: OriginGestureBuilder = Object.freeze({
  from: fromBuilder,
  to: toStage(Object.freeze({ kind: "anywhere" })),
});
