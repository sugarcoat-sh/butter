import type { Component, ComputedRef, CSSProperties, ShallowRef } from "vue";

export type PropsOf<T> =
  T extends abstract new (...args: any[]) => { $props: infer P }
    ? P
    : T extends (props: infer P, ...args: any[]) => any
      ? P
      : never;

/**
 * A view is a recipe for creating a Vue component, not a mounted instance.
 *
 * Forward navigation uses the recipe to create a mounted history entry. That
 * instance remains mounted until a committed back operation pops it.
 *
 * @typeParam Props - The props accepted by the component recipe.
 */
export interface OriginView<
  T extends Component = Component,
  // Props extends Record<string, unknown> = Record<string, unknown>,
> {
  /** The Vue component definition that will be mounted for this recipe. */
  readonly component: T;
  /** Props passed to the component when the recipe is mounted. */
  readonly props?: Readonly<PropsOf<T>>;
  /**
   * A developer-facing recipe identity used in diagnostics and as the prefix
   * of generated scene-node keys. It does not make Vue reuse an instance.
   */
  readonly key?: string;
  /** A human-readable label used by diagnostics and DOM data attributes. */
  readonly name?: string;
}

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
 * Visibility/lifecycle role of a mounted scene node.
 *
 * - `active`: currently exposed for normal interaction.
 * - `transitioning`: participating in at least one live operation edge.
 * - `exposed`: retained and visually presented behind/beside the active entry,
 *   but inert.
 * - `parked`: retained in history but visually hidden and inert.
 */
export type OriginSceneNodeState =
  "active" | "transitioning" | "exposed" | "parked";

/** A rectangle measured in viewport CSS pixels. */
export interface OriginRect {
  /** Distance from the viewport's top edge in CSS pixels. */
  top: number;
  /** Distance from the viewport's left edge in CSS pixels. */
  left: number;
  /** Rectangle width in CSS pixels. */
  width: number;
  /** Rectangle height in CSS pixels. */
  height: number;
}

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
   * Normalized positive release velocity that can commit a deliberate flick
   * once progress has reached at least `0.06`.
   *
   * @defaultValue `0.9`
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

/**
 * Read-only diagnostic representation of one mounted scene node.
 *
 * A node corresponds to one currently mounted Vue component instance.
 */
export interface OriginSceneNode {
  /** Unique identity for this particular mounted scene node. */
  readonly key: string;
  /** Monotonically increasing creation order within the scene. */
  readonly sequence: number;
  /** Recipe used to create the node's component. */
  readonly view: OriginView;
  /** Recipes for the retained instance chain preceding this node. */
  readonly history: readonly OriginView[];
  /** Key of the retained mounted entry immediately before this node. */
  readonly previousNodeKey?: string;
  /** Current visibility/lifecycle role of this mounted instance. */
  readonly state: OriginSceneNodeState;
  /**
   * Operation edge positioning this node as its target. This may identify a
   * connected resting edge that is intentionally absent from live-operation
   * diagnostics.
   */
  readonly incomingOperationId?: number;
}

/** Read-only diagnostic representation of one live operation edge. */
export interface OriginOperation {
  /** Unique, monotonically increasing operation identity within the scene. */
  readonly id: number;
  /** Key of the mounted component that originated the operation. */
  readonly originKey: string;
  /** Key of the newly created or retained target component. */
  readonly targetKey: string;
  /** Original history entry targeted before visual-edge rewrites. */
  readonly entryTargetKey: string;
  /** Choreography currently calculating this edge's effects. */
  readonly choreography: OriginChoreography;
  /** Target stacking relationship to the origin. */
  readonly placement: OriginPlacement;
  /** Retained-history behavior performed if this operation commits. */
  readonly history: OriginHistoryMode;
  /** Normalized progress in the inclusive range `0..1`. */
  readonly progress: number;
  /** Latest normalized velocity in progress units per second. */
  readonly velocity: number;
  /** Current operation lifecycle phase. */
  readonly phase: OriginOperationPhase;
  /** Selected operation outcome. */
  readonly intent: OriginOperationIntent;
}

/**
 * Node-local information supplied to component-owned action factories.
 *
 * There is deliberately no global `current` or `active` view. The component
 * handling the event is the origin represented by this context.
 */
export interface OriginContext {
  /** Unique key of the mounted node that owns the interaction. */
  readonly nodeKey: string;
  /** Recipe used to create the origin node. */
  readonly view: OriginView;
  /** Whether this retained history entry has a mounted previous instance. */
  readonly canGoBack: boolean;
  /** Recipe belonging to the retained previous instance, when available. */
  readonly previous?: OriginView;
  /** Recipes belonging to all retained instances preceding this node. */
  readonly history: readonly OriginView[];
}

/** Options controlling how a manually managed operation is resolved. */
export interface OriginFinishOptions {
  /**
   * Override the choreography's progress/velocity decision. Omit it to use the
   * choreography's commit thresholds.
   */
  commit?: boolean;
  /**
   * Whether to run the settling spring before finalizing the graph.
   *
   * @defaultValue `true`
   */
  animate?: boolean;
}

/** Imperative controller for one mounted, live operation edge. */
export interface OriginOperationHandle {
  /** Identity of the live operation controlled by this handle. */
  readonly id: number;
  /** Key of the source node that created the operation. */
  readonly originKey: string;
  /** Key of the newly mounted or retained target node. */
  readonly targetKey: string;
  /**
   * Set interactive progress and optional velocity.
   *
   * Progress is clamped to `0..1`. Velocity is normalized to progress units
   * per second and is used by the choreography's flick threshold.
   */
  update(progress: number, velocity?: number): void;
  /**
   * Select commit/cancel, run the settling spring, and finalize the scene.
   *
   * @returns `true` when the target was retained, otherwise `false`.
   */
  finish(options?: OriginFinishOptions): Promise<boolean>;
  /** Cancel the operation and remove its target branch. */
  cancel(options?: Pick<OriginFinishOptions, "animate">): Promise<void>;
}

/**
 * A self-contained scene graph, view-recipe history, and animation compositor.
 *
 * Multiple scenes may coexist and do not share nodes, history, or operations.
 */
export interface OriginScene {
  /** Reactive snapshot of every currently mounted node. */
  readonly nodes: ComputedRef<readonly OriginSceneNode[]>;
  /** Reactive snapshot of every live animation/gesture operation. */
  readonly operations: ComputedRef<readonly OriginOperation[]>;
  /** Keys of visible operation-graph roots; parked history is excluded. */
  readonly roots: Readonly<ShallowRef<readonly string[]>>;
  /** Return the node-local action context for a mounted node key. */
  contextFor(nodeKey: string): OriginContext;
  /**
   * Create a forward target or reveal a retained back target, then return
   * manual control of its operation.
   *
   * @throws If the origin is missing, parked/exposed and inert, or already owns
   * an outgoing operation.
   */
  begin(
    originKey: string,
    action: OriginAction,
  ): Promise<OriginOperationHandle>;
  /**
   * Resolve a target and commit it programmatically using the settling spring.
   *
   * @returns `true` once the target has been committed.
   */
  perform(originKey: string, action: OriginAction): Promise<boolean>;
  /** @internal Register or unregister a scene node's host element. */
  registerElement(nodeKey: string, element: HTMLElement | null): void;
  /** @internal Register or unregister the scene container used for measurement. */
  registerContainer(element: HTMLElement | null): void;
  /** @internal Calculate the fully composited inline style for one node host. */
  styleForNode(nodeKey: string): CSSProperties;
  /** @internal Determine whether a node should currently receive pointer input. */
  isNodeInteractive(nodeKey: string): boolean;
}

/** Node-scoped controls returned by {@link useOrigin}. */
export interface UseOrigin {
  /** Key of the mounted node containing the calling component. */
  readonly nodeKey: string;
  /** Scene containing the calling component. */
  readonly scene: OriginScene;
  /** Reactive context for the calling component's scene node. */
  readonly context: ComputedRef<OriginContext>;
  /** Reactive shorthand for `context.value.view`. */
  readonly view: ComputedRef<OriginView>;
  /** Reactive shorthand for `context.value.previous`. */
  readonly previous: ComputedRef<OriginView | undefined>;
  /** Reactive shorthand for `context.value.canGoBack`. */
  readonly canGoBack: ComputedRef<boolean>;
  /** Begin an interactively controlled operation from this component. */
  begin(action: OriginAction): Promise<OriginOperationHandle>;
  /** Programmatically create and commit a target from this component. */
  perform(action: OriginAction): Promise<boolean>;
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
 *   forward by the threshold distance on recognition so the content stays
 *   exactly under the finger.
 */
export type OriginGestureProgressAnchor = "recognition" | "pointerdown";

/** Values available when a custom `.complete()` policy runs on pointer-up. */
export interface OriginGestureCompletionContext {
  /** Component instance that originated the gesture. */
  readonly origin: OriginContext;
  /** Recognized movement direction. */
  readonly direction: OriginGestureDirection;
  /** Normalized directed distance, clamped to `0..1`. */
  readonly progress: number;
  /** Latest normalized progress units per second. */
  readonly velocity: number;
  /**
   * Directed movement in CSS pixels, measured from the same anchor as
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
  /** Discriminator used by the compatibility recognizer overload. */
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
}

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
}

/** Builder stage after a custom completion policy has been selected. */
export interface OriginGestureCompletedBuilder {
  /** Select the target/history mutation performed on commit. */
  navigate(
    factory: OriginGestureNavigationFactory,
  ): OriginGestureNavigationBuilder;
}

/** Final builder stage waiting for visual choreography. */
export interface OriginGestureNavigationBuilder {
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

/** Configuration consumed by {@link useOriginGesture}. */
export interface OriginGestureOptions {
  /**
   * Direction in which the pointer moves to advance the operation.
   *
   * The starting edge is the opposite side: `right` begins at the left edge,
   * `left` at the right edge, `down` at the top, and `up` at the bottom.
   */
  direction: OriginGestureDirection;
  /**
   * Restrict pointer-down to this many CSS pixels from the gesture host's
   * starting edge. Omit it to recognize across the entire host.
   *
   * This is relative to the bound element, not necessarily the browser
   * viewport. Use a positive number such as `24` or `36`.
   */
  edge?: number;
  /**
   * Minimum directed movement in CSS pixels before the gesture captures.
   *
   * Movement must also dominate the cross-axis by a factor of `1.15`.
   *
   * @defaultValue `8`
   */
  threshold?: number;
  /**
   * Where operation progress is measured from.
   *
   * @defaultValue `"recognition"`
   */
  progressFrom?: OriginGestureProgressAnchor;
  /**
   * Resolve the scene action after directional recognition succeeds.
   *
   * Returning no action abandons recognition without modifying the scene.
   */
  action(context: OriginContext): MaybeOriginAction;
}

/**
 * DOM bindings returned by {@link useOriginGesture}.
 *
 * Spread or attach all four handlers to the same `HTMLElement`. Apply
 * {@link style} as well so native scrolling is preserved on the cross-axis.
 */
export interface OriginGestureBinding {
  /** Required size and `touch-action` styles for the gesture host. */
  readonly style: Readonly<CSSProperties>;
  /** Pointer-down handler that records a potentially eligible gesture. */
  readonly onPointerdown: (event: PointerEvent) => void;
  /** Pointer-move handler that recognizes and updates the operation. */
  readonly onPointermove: (event: PointerEvent) => void;
  /** Pointer-up handler that commits or cancels using progress and velocity. */
  readonly onPointerup: (event: PointerEvent) => void;
  /** Pointer-cancel handler that abandons any captured operation. */
  readonly onPointercancel: () => void;
}

/** Props shared by both `OriginGesture` declaration styles. */
export interface OriginGestureBaseProps {
  /**
   * Native HTML tag rendered as the gesture host.
   *
   * @defaultValue `"div"`
   */
  as?: string;
}

/** Builder-definition props accepted by the `OriginGesture` component. */
export interface OriginGestureDefinitionProps extends OriginGestureBaseProps {
  /** Immutable definition produced by the {@link gesture} builder. */
  gesture: OriginGestureDefinition;
  /** Builder definitions already contain direction. */
  direction?: never;
  /** Builder definitions already contain their start policy. */
  edge?: never;
  /** Builder definitions already contain recognition tuning. */
  threshold?: never;
  /** Builder definitions already contain recognition tuning. */
  progressFrom?: never;
  /** Builder definitions already contain their navigation factory. */
  action?: never;
}

/** Legacy option props accepted by the `OriginGesture` component. */
export interface OriginGestureLegacyProps extends OriginGestureBaseProps {
  /** Legacy component declarations do not provide a builder definition. */
  gesture?: never;
  /** Direction in which pointer movement advances operation progress. */
  direction: OriginGestureDirection;
  /**
   * Eligible pointer-down width in CSS pixels from the host's starting edge.
   * Omit it to allow the full component surface.
   */
  edge?: number;
  /**
   * Directed movement required before capture.
   *
   * @defaultValue `8`
   */
  threshold?: number;
  /**
   * Where operation progress is measured from.
   *
   * @defaultValue `"recognition"`
   */
  progressFrom?: OriginGestureProgressAnchor;
  /** Node-local action factory invoked only after recognition succeeds. */
  action(context: OriginContext): MaybeOriginAction;
}

/**
 * Public props accepted by the `OriginGesture` convenience component.
 *
 * Prefer the builder-definition form. The legacy direction/action form remains
 * available for compatibility.
 */
export type OriginGestureProps =
  OriginGestureDefinitionProps | OriginGestureLegacyProps;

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
   * policy. Definitions should be created by the owning page component.
   */
  gestures: readonly OriginGestureDefinition[];
}

/** Public props accepted by the `OriginScene` renderer component. */
export interface OriginSceneProps {
  /** Scene instance whose flat component nodes should be rendered. */
  scene: OriginScene;
}

/**
 * Injection payload provided by each stable scene-node host.
 *
 * @internal
 */
export interface OriginNodeScope {
  /** Scene containing the node. */
  readonly scene: OriginScene;
  /** Unique key of the mounted node. */
  readonly nodeKey: string;
}

/**
 * Mutable operation storage used by the scene implementation.
 *
 * @internal
 */
export interface MutableOriginOperation {
  /** Unique operation identity. */
  id: number;
  /** Origin node key. */
  originKey: string;
  /** Newly created or retained target node key. */
  targetKey: string;
  /** Original history entry targeted before visual-edge rewrites. */
  entryTargetKey: string;
  /** Visual choreography for this edge. */
  choreography: OriginChoreography;
  /** Target stacking relationship. */
  placement: OriginPlacement;
  /** Retained-history behavior selected for this operation. */
  history: OriginHistoryMode;
  /** Normalized progress. */
  progress: number;
  /** Normalized velocity. */
  velocity: number;
  /** Current lifecycle phase. */
  phase: OriginOperationPhase;
  /** Selected outcome. */
  intent: OriginOperationIntent;
  /** Measured origin bounds, when an element was available. */
  originRect?: OriginRect;
  /** Measured target bounds, after the target mounted. */
  targetRect?: OriginRect;
}
