import type { CSSProperties, MaybeRefOrGetter } from "vue";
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
      readonly edge: OriginGestureEdge;
      readonly distance: OriginGestureDistance;
    }
  | {
      /** Recognize pointer-down when application policy returns `true`. */
      readonly kind: "when";
      readonly predicate: OriginGestureStartPredicate;
    }
  | {
      /**
       * Recognize pointer-down while a scroller is at one edge. The gesture
       * shares its axis with that scroller's native scrolling.
       */
      readonly kind: "scroll-edge";
      readonly scroller: OriginGestureScroller;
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

/** Values available when a custom `.complete()` policy runs on pointer-up. */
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
  /** Native pointer-up event that ended the interaction. */
  readonly event: PointerEvent;
  /** Element carrying the gesture's pointer handlers. */
  readonly host: HTMLElement;
  /** Gesture-host bounds captured at pointer-down. */
  readonly bounds: OriginRect;
  /** Pointer position captured at pointer-down. */
  readonly start: OriginGesturePoint;
  /** Pointer position at release. */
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
  readonly commitHandlers?: readonly OriginGestureCommitHandler[];
  /** Handlers run when a drag starts to qualify to commit. See `.onArm()`. */
  readonly armHandlers?: readonly OriginGestureCommitHandler[];
  /** Handlers run when a drag stops qualifying to commit. */
  readonly disarmHandlers?: readonly OriginGestureCommitHandler[];
}

/**
 * Side effect run when a released gesture commits, such as haptic feedback.
 *
 * It runs once, synchronously at release, after the commit decision and
 * before the settling animation. It receives the same context as a
 * `.complete()` predicate. Errors are reported without interrupting the
 * operation.
 */
export type OriginGestureCommitHandler = (
  context: OriginGestureCompletionContext,
) => void;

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
   * Admit pointer-down only while `scroller` is scrolled to `edge`, for
   * example drag-down-to-dismiss only at the top of a list. Movement the
   * other way is left to the scroller. See {@link atScrollEdge}.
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
export interface OriginGestureDirectedBuilder {
  /** Override the choreography's default release decision. */
  complete(
    predicate: OriginGestureCompletionPredicate,
  ): OriginGestureCompletedBuilder;
  /** Select the target/history mutation while retaining default completion. */
  navigate(
    factory: OriginGestureNavigationFactory,
  ): OriginGestureNavigationBuilder;
  /** Run `handler` when a release commits. Handlers accumulate in order. */
  onCommit(handler: OriginGestureCommitHandler): OriginGestureDirectedBuilder;
  /**
   * Run `handler` during a drag when releasing would start to commit, for
   * example for a "release now" haptic. See `.onArm()` in the API reference.
   */
  onArm(handler: OriginGestureCommitHandler): OriginGestureDirectedBuilder;
  /** Run `handler` during a drag when releasing would no longer commit. */
  onDisarm(handler: OriginGestureCommitHandler): OriginGestureDirectedBuilder;
}

/** Builder stage after a custom completion policy has been selected. */
export interface OriginGestureCompletedBuilder {
  /** Select the target/history mutation performed on commit. */
  navigate(
    factory: OriginGestureNavigationFactory,
  ): OriginGestureNavigationBuilder;
  /** Run `handler` when a release commits. Handlers accumulate in order. */
  onCommit(handler: OriginGestureCommitHandler): OriginGestureCompletedBuilder;
  /**
   * Run `handler` during a drag when releasing would start to commit, for
   * example for a "release now" haptic. See `.onArm()` in the API reference.
   */
  onArm(handler: OriginGestureCommitHandler): OriginGestureCompletedBuilder;
  /** Run `handler` during a drag when releasing would no longer commit. */
  onDisarm(handler: OriginGestureCommitHandler): OriginGestureCompletedBuilder;
}

/** Final builder stage waiting for visual choreography. */
export interface OriginGestureNavigationBuilder {
  /** Attach visual choreography and produce an executable definition. */
  animate(choreography: OriginChoreography): OriginGestureDefinition;
  /** Run `handler` when a release commits. Handlers accumulate in order. */
  onCommit(handler: OriginGestureCommitHandler): OriginGestureNavigationBuilder;
  /**
   * Run `handler` during a drag when releasing would start to commit, for
   * example for a "release now" haptic. See `.onArm()` in the API reference.
   */
  onArm(handler: OriginGestureCommitHandler): OriginGestureNavigationBuilder;
  /** Run `handler` during a drag when releasing would no longer commit. */
  onDisarm(handler: OriginGestureCommitHandler): OriginGestureNavigationBuilder;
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
 * DOM bindings returned by {@link useOriginGesture}.
 *
 * Attach the pointer handlers to the same `HTMLElement` (and `onTouchmove`
 * when {@link needsTouchmove} is true), and apply
 * {@link style}: its `touch-action` keeps native scrolling on every axis no
 * gesture claims.
 */
export interface OriginGestureBinding {
  /**
   * Required size and `touch-action` styles for the gesture host. Reading it
   * inside a render function tracks changes to the gesture definitions.
   */
  readonly style: Readonly<CSSProperties>;
  /** Pointer-down handler that records a potentially eligible gesture. */
  readonly onPointerdown: (event: PointerEvent) => void;
  /** Pointer-move handler that recognizes and updates the operation. */
  readonly onPointermove: (event: PointerEvent) => void;
  /** Pointer-up handler that commits or cancels using progress and velocity. */
  readonly onPointerup: (event: PointerEvent) => void;
  /** Pointer-cancel handler that abandons any captured operation. */
  readonly onPointercancel: () => void;
  /**
   * Lost-capture handler. Cancels a captured gesture whose pointer capture
   * ends without a pointer-up, so the operation never stays stuck mid-way.
   */
  readonly onLostpointercapture: (event: PointerEvent) => void;
  /**
   * Touch-move handler for gestures that share an axis with native scrolling
   * (`.from.scrollEdge()`): it cancels scrolling for a touch such a gesture
   * claims, and leaves every other touch to the browser. Attach it as a
   * non-passive listener (Vue's `@touchmove` is), and only when
   * {@link needsTouchmove} is true.
   */
  readonly onTouchmove: (event: TouchEvent) => void;
  /**
   * Whether any gesture shares an axis with scrolling, so `onTouchmove` must
   * be attached. Leave it off otherwise: a non-passive touch listener makes
   * the browser wait for JavaScript on every touch move, which costs frames.
   */
  readonly needsTouchmove: boolean;
  /**
   * Extra listeners the host needs, as Vue props: `v-bind` them on the host.
   * Scroll-edge gestures track their scroller here (a passive scroll
   * listener), plus `onTouchmove` where the browser lacks directional
   * `touch-action`. Empty for ordinary gestures.
   */
  readonly listeners: Readonly<Record<string, (event: Event) => void>>;
  /** Function ref for the host element: `:ref="binding.ref"`. */
  readonly ref: (element: unknown) => void;
}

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
