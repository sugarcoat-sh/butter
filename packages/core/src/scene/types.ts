import type { ComputedRef, CSSProperties, ShallowRef } from "vue";
import type {
  OriginChoreography,
  OriginOperationIntent,
  OriginOperationPhase,
} from "../choreography";
import type {
  OriginAction,
  OriginHistoryMode,
  OriginPlacement,
  OriginView,
} from "../navigation";
import type { OriginRect } from "../shared";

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
  /**
   * Progress at which this operation began. `0`, unless it is a back that
   * caught a push still settling: that back starts where the push had got to,
   * so a push 70% of the way in gives a back starting at `0.3`.
   */
  readonly startProgress: number;
  /** Normalized progress in the inclusive range `0..1`. */
  readonly progress: number;
  /** Drag distance past either end of `progress`; usually `0`. */
  readonly overshoot: number;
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
   * Progress at which the operation began: `0`, unless it caught a push that
   * was still settling. Add it to a drag's own progress so the page continues
   * from where it was: `handle.update(handle.startProgress + dragged)`.
   */
  readonly startProgress: number;
  /**
   * The operation's selected outcome. It becomes `commit` or `cancel`
   * synchronously when `finish()` or `cancel()` is called, before settling.
   */
  readonly intent: OriginOperationIntent;
  /**
   * Set interactive progress and optional velocity.
   *
   * Progress is clamped to `0..1`; any excess is reported to choreographies as
   * `overshoot`. Velocity is normalized to progress units per second and is
   * used by the choreography's flick threshold.
   */
  update(progress: number, velocity?: number): void;
  /**
   * Select commit/cancel, run the settling spring, and finalize the scene.
   *
   * An operation has one final outcome, and every `finish()` call resolves
   * with it: also a release interrupted by `update()`, one decided by another
   * operation, and one made after the operation ended.
   *
   * @returns `true` when the target was retained, otherwise `false`.
   */
  finish(options?: OriginFinishOptions): Promise<boolean>;
  /** Cancel the operation and remove its target branch. */
  cancel(options?: Pick<OriginFinishOptions, "animate">): Promise<void>;
}

/** Most recently completed operation in a scene with debugging enabled. */
export interface OriginTransitionTiming {
  /** The operation that was measured. */
  readonly operationId: number;
  /** Whether it committed, rather than being cancelled. */
  readonly committed: boolean;
  /** Time from begin through target mounting and measurement. */
  readonly preparationMs: number;
  /** Elapsed time including user interaction and all spring releases. */
  readonly durationMs: number;
  /** Spring updates applied, excluding interactive pointer updates. */
  readonly springFrames: number;
  /** Longest spring frame interval, including the wait for the first frame. */
  readonly maxFrameMs: number;
}

/** Options used to create an independent origin scene. */
export interface CreateOriginSceneOptions {
  /**
   * One initial root recipe, or several independent roots rendered in the same
   * flat scene. Most applications begin with one root.
   */
  initial: OriginView | readonly OriginView[];
  /** Enable continuity warnings and transition timings for this scene only. */
  debug?: boolean;
}

/**
 * A self-contained scene graph, view-recipe history, and animation compositor.
 *
 * Multiple scenes may coexist and do not share nodes, history, or operations.
 */
export interface OriginScene {
  /** Null until an operation completes, or always null when debug is off. */
  readonly lastTransition: Readonly<ShallowRef<OriginTransitionTiming | null>>;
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
  /** Progress at which the operation began. */
  startProgress: number;
  /** Normalized progress. */
  progress: number;
  /** Drag distance past either end of `progress`. */
  overshoot: number;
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

/** Public props accepted by the `OriginScene` renderer component. */
export interface OriginSceneProps {
  /** Scene instance whose flat component nodes should be rendered. */
  scene: OriginScene;
  /**
   * Native HTML tag rendered as the scene container, for example `"main"` for
   * the scene that holds a page's main content.
   *
   * @defaultValue `"div"`
   */
  as?: string;
}
