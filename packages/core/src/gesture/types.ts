import type { CSSProperties, MaybeRefOrGetter, VNode } from "vue";
import type { OriginChoreography } from "../choreography";
import type { OriginNavigationIntent } from "../navigation";
import type { OriginContext } from "../scene/types";
import type { OriginRect } from "../shared";

/*
 * The public vocabulary of gestures: definitions, builder stages, contexts,
 * bindings, and component props.
 */

/** Direction in which pointer movement advances operation progress. */
export type OriginGestureDirection = "left" | "right" | "up" | "down";

/** Physical side of the gesture host used to admit pointer-down. */
export type OriginGestureEdge = "left" | "right" | "top" | "bottom";

/**
 * CSS length accepted by an edge-based gesture start rule.
 *
 * Numbers are interpreted as CSS pixels. Strings may use normal CSS lengths,
 * percentages, `calc()`, or `clamp()`, and are resolved against the gesture
 * host when pointer-down occurs.
 */
export type OriginGestureDistance = number | string;

/** A pointer position measured in viewport and gesture-host coordinates. */
export interface OriginGesturePoint {
  /** Viewport-relative horizontal position. */
  readonly clientX: number;
  /** Viewport-relative vertical position. */
  readonly clientY: number;
  /** Horizontal position relative to the gesture host's left edge. */
  readonly localX: number;
  /** Vertical position relative to the gesture host's top edge. */
  readonly localY: number;
}

/** Context supplied to a custom `.from.when()` start predicate. */
export interface OriginGestureStartContext {
  /** Native pointer-down event being considered. */
  readonly event: PointerEvent;
  /** Component instance from which the gesture would originate. */
  readonly origin: OriginContext;
  /** Element carrying the gesture's pointer handlers. */
  readonly host: HTMLElement;
  /** Gesture-host bounds captured at pointer-down. */
  readonly bounds: OriginRect;
  /** Pointer position at pointer-down. */
  readonly point: OriginGesturePoint;
}

/**
 * Synchronous predicate deciding whether a pointer-down may become a gesture.
 *
 * Directional recognition still occurs later, after movement passes the
 * configured intent threshold.
 */
export type OriginGestureStartPredicate = (
  context: OriginGestureStartContext,
) => boolean;

/** Start policy stored in a completed gesture definition. */
export type OriginGestureStart =
  | {
      /** Recognize pointer-down anywhere on the host. */
      readonly kind: "anywhere";
    }
  | {
      /** Recognize pointer-down within a CSS distance of one host side. */
      readonly kind: "edge";
      /** The side pointer-down must be near. */
      readonly edge: OriginGestureEdge;
      /** How near, resolved against the host at pointer-down. */
      readonly distance: OriginGestureDistance;
    }
  | {
      /** Recognize pointer-down when application policy returns `true`. */
      readonly kind: "when";
      /** Called at pointer-down. */
      readonly predicate: OriginGestureStartPredicate;
    }
  | {
      /**
       * Recognize pointer-down in a scroller while it is at one edge, or
       * anywhere outside it. The gesture shares its axis with that scroller's
       * native scrolling.
       */
      readonly kind: "scroll-edge";
      /** The scroll container that shares the axis. */
      readonly scroller: OriginGestureScroller;
      /** The end it must be scrolled to. */
      readonly edge: OriginGestureEdge;
    };

/** Direction-recognition tuning accepted by `.to.left()` and its siblings. */
export interface OriginGestureDirectionOptions {
  /**
   * Minimum directed movement in CSS pixels before the gesture captures.
   *
   * @defaultValue `8`
   */
  readonly threshold?: number;
  /**
   * Ratio by which directed movement must exceed cross-axis movement.
   *
   * @defaultValue `1.15`
   */
  readonly axisDominance?: number;
  /**
   * Movement that counts as full progress (`1`), resolved at pointer-down.
   * A CSS length (numbers are pixels, `%` is of the host), or a function
   * returning pixels, for example to measure a drawer narrower than the host.
   *
   * @defaultValue the host's width (horizontal) or height (vertical)
   */
  readonly distance?: OriginGestureProgressDistance;
  /**
   * Where operation progress is measured from.
   *
   * See {@link OriginGestureProgressAnchor}.
   *
   * @defaultValue `"recognition"`
   */
  readonly progressFrom?: OriginGestureProgressAnchor;
}

/**
 * Point from which a recognized gesture measures its progress.
 *
 * - `"recognition"`: the pointer position at which movement crossed the
 *   intent threshold. The animation starts at zero and follows the pointer
 *   from there, with no visible jump.
 * - `"pointerdown"`: the original pointer-down position. The animation jumps
 *   forward by the movement needed to recognize, so the content stays exactly
 *   under the finger.
 */
export type OriginGestureProgressAnchor = "recognition" | "pointerdown";

/**
 * Movement that counts as full progress: a CSS length, or a function that
 * returns pixels, measured at pointer-down.
 */
export type OriginGestureProgressDistance =
  | OriginGestureDistance
  | ((context: {
      readonly host: HTMLElement;
      readonly bounds: OriginRect;
    }) => number);

/** Values passed to a `.complete()` policy and to the gesture's hooks. */
export interface OriginGestureCompletionContext {
  /** Component instance that originated the gesture. */
  readonly origin: OriginContext;
  /** Recognized movement direction. */
  readonly direction: OriginGestureDirection;
  /**
   * How much of the way still to go the finger has covered, `0..1`: the
   * directed distance divided by the gesture distance. When the gesture caught
   * a page part-way through a transition, only the part left counts.
   */
  readonly progress: number;
  /** Latest normalized progress units per second. */
  readonly velocity: number;
  /**
   * Directed movement in CSS pixels, measured from the same point as
   * `progress` (see {@link OriginGestureDirectionOptions.progressFrom}).
   */
  readonly distance: number;
  /** Absolute cross-axis movement from pointer-down in CSS pixels. */
  readonly crossDistance: number;
  /** Elapsed time since pointer-down in milliseconds. */
  readonly duration: number;
  /** The drag's latest pointer event: the pointer-up when it is a release. */
  readonly event: PointerEvent;
  /** Element carrying the gesture's pointer handlers. */
  readonly host: HTMLElement;
  /** Gesture-host bounds captured at pointer-down. */
  readonly bounds: OriginRect;
  /** Pointer position captured at pointer-down. */
  readonly start: OriginGesturePoint;
  /** Pointer position in `event`. */
  readonly current: OriginGesturePoint;
}

/** Synchronous commit/cancel policy installed by `.complete()`. */
export type OriginGestureCompletionPredicate = (
  context: OriginGestureCompletionContext,
) => boolean;

/**
 * Values accepted from a gesture builder's `.navigate()` factory.
 *
 * A promise supports lazy view selection. Stale resolutions are discarded if
 * the pointer has already ended or been cancelled.
 */
export type MaybeOriginNavigationIntent =
  | OriginNavigationIntent
  | null
  | undefined
  | Promise<OriginNavigationIntent | null | undefined>;

/** Factory that resolves navigation after directional recognition succeeds. */
export type OriginGestureNavigationFactory = (
  context: OriginContext,
) => MaybeOriginNavigationIntent;

/**
 * Immutable, executable result of a complete gesture builder chain.
 *
 * Pass this object to {@link useOriginGesture}. An omitted `.from` step is
 * represented as an `anywhere` start rule.
 */
export interface OriginGestureDefinition {
  /** Identifies a definition produced by the {@link gesture} builder. */
  readonly kind: "origin-gesture-definition";
  /** Pointer-down eligibility policy. */
  readonly start: OriginGestureStart;
  /** Direction in which movement advances operation progress. */
  readonly direction: OriginGestureDirection;
  /** Directional intent recognition tuning. */
  readonly recognition: Readonly<OriginGestureDirectionOptions>;
  /**
   * Optional release decision. When omitted, choreography thresholds decide.
   */
  readonly completion?: OriginGestureCompletionPredicate;
  /** Node-local destination/history resolver. */
  readonly navigation: OriginGestureNavigationFactory;
  /** Visual routine paired with the navigation intent. */
  readonly choreography: OriginChoreography;
  /** Handlers run, in order, when a release commits. See `.onCommit()`. */
  readonly commitHandlers: readonly OriginGestureCommitHandler[];
  /** Handlers run when a drag starts to qualify to commit. See `.onArm()`. */
  readonly armHandlers: readonly OriginGestureCommitHandler[];
  /** Handlers run when a drag stops qualifying to commit. */
  readonly disarmHandlers: readonly OriginGestureCommitHandler[];
  /** Handlers run when a drag ends without committing. See `.onCancel()`. */
  readonly cancelHandlers: readonly OriginGestureCommitHandler[];
}

/**
 * Side effect of a gesture, such as haptic feedback, run by one of the
 * {@link OriginGestureHooks}.
 *
 * It runs synchronously, inside the pointer event whenever the operation has
 * already begun. It receives the same context as a `.complete()` predicate.
 * Errors are reported without interrupting the operation.
 */
export type OriginGestureCommitHandler = (
  context: OriginGestureCompletionContext,
) => void;

/**
 * Side effects available at every builder stage after the direction. Each
 * returns the same stage, so they fit anywhere in the chain and accumulate in
 * order.
 *
 * While dragging, `onArm` and `onDisarm` alternate, starting with `onArm`. The
 * drag then ends with exactly one `onCommit` or `onCancel`, and nothing runs
 * after it, so undo there whatever the others did. A drag that begins no
 * operation, because `.navigate()` declined, runs none of them.
 */
export interface OriginGestureHooks<Stage> {
  /**
   * Run `handler` during a drag when releasing would start to commit, for
   * example for a "release now" haptic. See `.onArm()` in the API reference.
   */
  onArm(handler: OriginGestureCommitHandler): Stage;
  /**
   * Run `handler` during a drag when releasing would no longer commit. It does
   * not run at release: see `onCancel`.
   */
  onDisarm(handler: OriginGestureCommitHandler): Stage;
  /**
   * Run `handler` once when the drag ends and commits. A quick flick commits
   * without `onArm` having run.
   */
  onCommit(handler: OriginGestureCommitHandler): Stage;
  /**
   * Run `handler` once when the drag ends without committing: released too
   * early, flicked back, or interrupted by the browser or by unmounting.
   */
  onCancel(handler: OriginGestureCommitHandler): Stage;
}

/** Direction-selection stage shared by `gesture.to` and `.from.*().to`. */
export interface OriginGestureToBuilder {
  /** Recognize leftward pointer movement. */
  left(options?: OriginGestureDirectionOptions): OriginGestureDirectedBuilder;
  /** Recognize rightward pointer movement. */
  right(options?: OriginGestureDirectionOptions): OriginGestureDirectedBuilder;
  /** Recognize upward pointer movement. */
  up(options?: OriginGestureDirectionOptions): OriginGestureDirectedBuilder;
  /** Recognize downward pointer movement. */
  down(options?: OriginGestureDirectionOptions): OriginGestureDirectedBuilder;
}

/** Stage produced after a `.from` policy has been selected. */
export interface OriginGestureFromSelection {
  /** Select the direction that advances this gesture. */
  readonly to: OriginGestureToBuilder;
}

/** Optional pointer-down policy exposed at the start of a gesture chain. */
export interface OriginGestureFromBuilder {
  /** Admit pointer-down within `distance` of the host's left edge. */
  left(distance: OriginGestureDistance): OriginGestureFromSelection;
  /** Admit pointer-down within `distance` of the host's right edge. */
  right(distance: OriginGestureDistance): OriginGestureFromSelection;
  /** Admit pointer-down within `distance` of the host's top edge. */
  top(distance: OriginGestureDistance): OriginGestureFromSelection;
  /** Admit pointer-down within `distance` of the host's bottom edge. */
  bottom(distance: OriginGestureDistance): OriginGestureFromSelection;
  /** Admit pointer-down anywhere on the gesture host. */
  anywhere(): OriginGestureFromSelection;
  /** Admit pointer-down when a synchronous application predicate succeeds. */
  when(predicate: OriginGestureStartPredicate): OriginGestureFromSelection;
  /**
   * Share an axis with `scroller`: inside it, admit pointer-down only while it
   * is scrolled to `edge`; elsewhere on the host, always. A sheet can then be
   * pulled down by its header at any time, and by its list only from the top.
   * Movement the other way is left to the scroller.
   */
  scrollEdge(
    scroller: OriginGestureScroller,
    edge: OriginGestureEdge,
  ): OriginGestureFromSelection;
}

/**
 * A scroll container: an element, a ref or getter returning one, or a CSS
 * selector resolved inside the gesture host.
 */
export type OriginGestureScroller =
  MaybeRefOrGetter<Element | null | undefined> | string;

/** Builder stage after direction is known and completion remains optional. */
export interface OriginGestureDirectedBuilder extends OriginGestureHooks<OriginGestureDirectedBuilder> {
  /** Override the choreography's default release decision. */
  complete(
    predicate: OriginGestureCompletionPredicate,
  ): OriginGestureCompletedBuilder;
  /** Select the target/history mutation while retaining default completion. */
  navigate(
    factory: OriginGestureNavigationFactory,
  ): OriginGestureNavigationBuilder;
}

/** Builder stage after a custom completion policy has been selected. */
export interface OriginGestureCompletedBuilder extends OriginGestureHooks<OriginGestureCompletedBuilder> {
  /** Select the target/history mutation performed on commit. */
  navigate(
    factory: OriginGestureNavigationFactory,
  ): OriginGestureNavigationBuilder;
}

/** Final builder stage waiting for visual choreography. */
export interface OriginGestureNavigationBuilder extends OriginGestureHooks<OriginGestureNavigationBuilder> {
  /** Attach visual choreography and produce an executable definition. */
  animate(choreography: OriginChoreography): OriginGestureDefinition;
}

/** Root of the immutable fluent gesture-definition API. */
export interface OriginGestureBuilder {
  /** Optionally constrain where pointer-down may begin. */
  readonly from: OriginGestureFromBuilder;
  /**
   * Select movement direction with an implicit `from.anywhere()` start.
   */
  readonly to: OriginGestureToBuilder;
}

/**
 * Props returned by {@link useOriginGesture}: `v-bind` them on the one element
 * that recognizes the gestures.
 *
 * Bind the whole object. Which listeners it holds depends on the gestures and
 * the browser, and changes with them.
 */
// A type alias, because `h()` and `mergeProps()` do not accept interfaces.
export type OriginGestureBinding = {
  /**
   * Full size, and a `touch-action` that keeps native scrolling on every pan
   * no gesture needs.
   */
  readonly style: Readonly<CSSProperties>;
  /** Records a potentially eligible gesture. */
  readonly onPointerdown: (event: PointerEvent) => void;
  /** Recognizes the gesture and updates its operation. */
  readonly onPointermove: (event: PointerEvent) => void;
  /** Commits or cancels, using progress and velocity. */
  readonly onPointerup: (event: PointerEvent) => void;
  /** Abandons any captured operation. */
  readonly onPointercancel: () => void;
  /**
   * Cancels a captured gesture whose pointer capture ends without a
   * pointer-up, so the operation never stays stuck mid-way.
   */
  readonly onLostpointercapture: (event: PointerEvent) => void;
  /** Tracks the scroller of `.from.scrollEdge()` gestures. */
  readonly onScrollCapture?: () => void;
  /**
   * Claims touches for `.from.scrollEdge()` gestures where the browser lacks
   * directional `touch-action`.
   */
  readonly onTouchmove?: (event: TouchEvent) => void;
  /** Learns the host element, leaving `ref` free for the application. */
  readonly onVnodeMounted: (vnode: VNode) => void;
  /** Forgets the host element. */
  readonly onVnodeBeforeUnmount: (vnode: VNode) => void;
};

/** Public props accepted by the `OriginGesture` convenience component. */
export interface OriginGestureProps {
  /**
   * Native HTML tag rendered as the gesture host.
   *
   * @defaultValue `"div"`
   */
  as?: string;
  /**
   * Immutable definition produced by the {@link gesture} builder. Replacing
   * it takes effect from the next pointer-down; a gesture in progress keeps
   * the definition it started with.
   */
  gesture: OriginGestureDefinition;
}

/** Public props accepted by the multi-definition gesture surface component. */
export interface OriginGestureSurfaceProps {
  /**
   * Native HTML tag rendered as the shared gesture host.
   *
   * @defaultValue `"div"`
   */
  as?: string;
  /**
   * Complete immutable definitions installed on the shared host.
   *
   * The surface adds no start, direction, completion, navigation, or animation
   * policy. Definitions should be created by the owning page component. The
   * list may change; a gesture in progress keeps the definition it started
   * with.
   */
  gestures: readonly OriginGestureDefinition[];
}
