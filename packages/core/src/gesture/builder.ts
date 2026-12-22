import type { OriginChoreography } from "../choreography";
import type {
  OriginGestureBuilder,
  OriginGestureCommitHandler,
  OriginGestureCompletedBuilder,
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
  OriginGestureScroller,
  OriginGestureStart,
  OriginGestureStartPredicate,
  OriginGestureToBuilder,
} from "./types";

/*
 * Immutable fluent builder. Each stage is a frozen object holding the choices
 * made so far in a frozen draft; the final `.animate()` produces a frozen
 * definition. The hooks, such as `.onCommit()`, are available at every stage
 * after the direction and return the same stage with the handler appended.
 *
 *   gesture[.from.<start>].to.<direction>()[.complete()].navigate().animate()
 */

/** Choices accumulated by the builder before `.animate()`. */
interface GestureDraft {
  readonly start: OriginGestureStart;
  readonly direction: OriginGestureDirection;
  readonly recognition: Readonly<OriginGestureDirectionOptions>;
  readonly completion?: OriginGestureCompletionPredicate;
  readonly commitHandlers: readonly OriginGestureCommitHandler[];
  readonly armHandlers: readonly OriginGestureCommitHandler[];
  readonly disarmHandlers: readonly OriginGestureCommitHandler[];
  readonly cancelHandlers: readonly OriginGestureCommitHandler[];
}

type HandlerList =
  "commitHandlers" | "armHandlers" | "disarmHandlers" | "cancelHandlers";

/**
 * `.onArm()`, `.onDisarm()`, `.onCommit()`, and `.onCancel()` for a stage: each
 * rebuilds the same stage from the draft with the handler appended.
 */
function hookMethods<Draft extends GestureDraft, Stage>(
  draft: Draft,
  stage: (draft: Draft) => Stage,
) {
  const append = (list: HandlerList) => (handler: OriginGestureCommitHandler) =>
    stage(
      Object.freeze({
        ...draft,
        [list]: Object.freeze([...draft[list], handler]),
      }),
    );
  return {
    onArm: append("armHandlers"),
    onDisarm: append("disarmHandlers"),
    onCommit: append("commitHandlers"),
    onCancel: append("cancelHandlers"),
  };
}

function navigationStage(
  draft: GestureDraft & { readonly navigation: OriginGestureNavigationFactory },
): OriginGestureNavigationBuilder {
  return Object.freeze({
    animate: (choreography: OriginChoreography): OriginGestureDefinition =>
      Object.freeze({
        kind: "origin-gesture-definition",
        start: draft.start,
        direction: draft.direction,
        recognition: draft.recognition,
        completion: draft.completion,
        navigation: draft.navigation,
        choreography,
        commitHandlers: draft.commitHandlers,
        armHandlers: draft.armHandlers,
        disarmHandlers: draft.disarmHandlers,
        cancelHandlers: draft.cancelHandlers,
      }),
    ...hookMethods(draft, navigationStage),
  });
}

const navigateFrom =
  (draft: GestureDraft) => (navigation: OriginGestureNavigationFactory) =>
    navigationStage(Object.freeze({ ...draft, navigation }));

function completedStage(draft: GestureDraft): OriginGestureCompletedBuilder {
  return Object.freeze({
    navigate: navigateFrom(draft),
    ...hookMethods(draft, completedStage),
  });
}

function directedStage(draft: GestureDraft): OriginGestureDirectedBuilder {
  return Object.freeze({
    complete: (completion: OriginGestureCompletionPredicate) =>
      completedStage(Object.freeze({ ...draft, completion })),
    navigate: navigateFrom(draft),
    ...hookMethods(draft, directedStage),
  });
}

function toStage(start: OriginGestureStart): OriginGestureToBuilder {
  const direct =
    (direction: OriginGestureDirection) =>
    (options: OriginGestureDirectionOptions = {}) =>
      directedStage(
        Object.freeze({
          start,
          direction,
          recognition: Object.freeze({ ...options }),
          commitHandlers: Object.freeze([]),
          armHandlers: Object.freeze([]),
          disarmHandlers: Object.freeze([]),
          cancelHandlers: Object.freeze([]),
        }),
      );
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

// Keep all eager builder setup behind one removable call for non-gesture imports.
function createGestureBuilder(): OriginGestureBuilder {
  const fromBuilder: OriginGestureFromBuilder = Object.freeze({
    left: fromEdge("left"),
    right: fromEdge("right"),
    top: fromEdge("top"),
    bottom: fromEdge("bottom"),
    anywhere: () => fromStage({ kind: "anywhere" }),
    when: (predicate: OriginGestureStartPredicate) =>
      fromStage({ kind: "when", predicate }),
    scrollEdge: (scroller: OriginGestureScroller, edge: OriginGestureEdge) =>
      fromStage({ kind: "scroll-edge", scroller, edge }),
  });

  return Object.freeze({
    from: fromBuilder,
    to: toStage(Object.freeze({ kind: "anywhere" })),
  });
}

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
 *   .complete(anyOf(progress(50), velocity(100)))
 *   .navigate(() => forward(originView(PanelView)))
 *   .animate(dropPanel);
 * ```
 */
export const gesture: OriginGestureBuilder =
  /* @__PURE__ */ createGestureBuilder();
