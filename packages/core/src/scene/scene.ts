import {
  computed,
  inject,
  markRaw,
  nextTick,
  shallowRef,
  type ComputedRef,
  type CSSProperties,
  type InjectionKey,
} from "vue";
import {
  composeEffects,
  normalizedEffect,
  type OriginEffect,
  type OriginEffectSet,
  type OriginSpring,
  type OriginOperationIntent,
} from "../choreography";
import type { OriginAction, OriginView } from "../navigation";
import {
  warn,
  clamp,
  clamp01,
  measureRect,
  prefersReducedMotion,
  windowRect,
  type OriginRect,
} from "../shared";
import {
  OriginSceneError,
  SceneGraph,
  shouldCommit,
  type SceneNodeRecord,
} from "./graph";
import type {
  CreateOriginSceneOptions,
  MutableOriginOperation,
  OriginContext,
  OriginFinishOptions,
  OriginOperation,
  OriginOperationHandle,
  OriginScene,
  OriginSceneNode,
  OriginTransitionTiming,
} from "./types";

// Compositing ---------------------------------------------------------------

/**
 * Compositor invariants rather than visual theming. They stay inline so a
 * missing optional stylesheet can never place scene nodes back into normal
 * block/flex flow and vertically stack views.
 *
 * Deliberately not frozen: it is spread once per node per frame, and V8
 * spreads frozen objects markedly slower.
 */
const NODE_BASE_STYLE: Readonly<CSSProperties> = {
  position: "absolute",
  inset: "0",
  width: "100%",
  height: "100%",
  overflow: "hidden",
};

/** Base z-index keeping every node above content outside the scene. */
const Z_INDEX_BASE = 1_000_000;
/** z-index distance between adjacent relative layers. */
const Z_INDEX_PER_LAYER = 10_000;

/**
 * Effect layers applied to a node, ordered outermost frame first.
 *
 * A node inherits the frame and target effects of every edge on its incoming
 * chain, then adds the frame and source effects of the edge it originates.
 * Ancestors' source effects are intentionally excluded: only the initiating
 * component receives the source side of an operation.
 *
 * @param effectsOf - The current effect set of an operation's choreography.
 */
export const nodeEffectLayers = (
  graph: SceneGraph,
  node: SceneNodeRecord,
  effectsOf: (operation: MutableOriginOperation) => OriginEffectSet,
): OriginEffect[] => {
  const chain = graph.incomingChain(node);
  // Evaluate choreographies node-first, then apply them outermost-first.
  const effectSets = chain.map(effectsOf);
  const layers: OriginEffect[] = [];
  for (let index = chain.length - 1; index >= 0; index -= 1) {
    const targetLayer = chain[index]!.placement === "above" ? 1 : -1;
    layers.push(
      normalizedEffect(effectSets[index]!.frame),
      normalizedEffect(effectSets[index]!.target, targetLayer),
    );
  }

  const outgoing = graph.presentedOutgoingOf(node.key);
  if (outgoing) {
    const effects = effectsOf(outgoing);
    layers.push(
      normalizedEffect(effects.frame),
      normalizedEffect(effects.source),
    );
  }
  return layers;
};

/** Collapse every effect layer applied to a node into its host's style. */
export const composeNodeStyle = (
  graph: SceneGraph,
  nodeKey: string,
  effectsOf: (operation: MutableOriginOperation) => OriginEffectSet,
): CSSProperties => {
  const node = graph.node(nodeKey);
  if (!node) return {};

  const { style, layer } = composeEffects(
    nodeEffectLayers(graph, node, effectsOf),
    NODE_BASE_STYLE,
  );
  style.zIndex = Z_INDEX_BASE + layer * Z_INDEX_PER_LAYER + node.sequence;
  style.pointerEvents = graph.isInteractive(nodeKey) ? "auto" : "none";
  if (node.state === "parked") {
    // Parked entries remain mounted in their original flat hosts. Keeping the
    // DOM preserves local component state and nested scroll positions, while
    // visibility/inert handling removes them from presentation.
    style.visibility = "hidden";
    style.contentVisibility = "hidden";
  }
  return style;
};

// Settling spring -----------------------------------------------------------

/*
 * A damped spring settles an operation toward 0 or 1. It keeps release
 * velocity continuous with pointer motion without imposing a fixed-duration
 * easing on custom choreographies.
 */

const DEFAULT_STIFFNESS = 280;
const DEFAULT_DAMPING = 30;
/** Fixed integration step, in seconds. */
const STEP = 1 / 120;
/** Frame durations are clamped to this range, in seconds. */
const MIN_FRAME = 0.001;
const MAX_FRAME = 0.032;
/** Release velocities beyond this magnitude are clamped. */
const MAX_INITIAL_VELOCITY = 8;
const POSITION_TOLERANCE = 0.002;
const VELOCITY_TOLERANCE = 0.02;

/** Position and velocity of a spring, in progress units. */
export interface SpringState {
  readonly position: number;
  readonly velocity: number;
}

/**
 * Advance a spring by one animation frame.
 *
 * @param elapsedMs - Time since the previous frame in milliseconds.
 */
export const stepSpring = (
  state: SpringState,
  target: number,
  elapsedMs: number,
  spring: OriginSpring = {},
): SpringState & { readonly done: boolean } => {
  const stiffness = spring.stiffness ?? DEFAULT_STIFFNESS;
  const damping = spring.damping ?? DEFAULT_DAMPING;
  const elapsed = clamp(elapsedMs / 1000, MIN_FRAME, MAX_FRAME);
  const iterations = Math.max(1, Math.ceil(elapsed / STEP));
  const dt = elapsed / iterations;
  let { position, velocity } = state;
  for (let index = 0; index < iterations; index += 1) {
    const acceleration = (target - position) * stiffness - velocity * damping;
    velocity += acceleration * dt;
    position += velocity * dt;
  }
  const done =
    Math.abs(target - position) < POSITION_TOLERANCE &&
    Math.abs(velocity) < VELOCITY_TOLERANCE;
  return { position, velocity, done };
};

/**
 * Run a spring on `requestAnimationFrame` until it rests at `target` or
 * `onFrame` returns `false` because its subject no longer exists.
 *
 * Each frame reports the raw position; the final frame reports exactly
 * `target` with zero velocity.
 */
export const runSpring = (
  from: SpringState,
  target: number,
  onFrame: (position: number, velocity: number, intervalMs: number) => boolean,
  spring: OriginSpring = {},
): Promise<void> =>
  new Promise<void>((resolve) => {
    let state: SpringState = {
      position: from.position,
      velocity: clamp(
        from.velocity,
        -MAX_INITIAL_VELOCITY,
        MAX_INITIAL_VELOCITY,
      ),
    };
    let previous = performance.now();

    const frame = (time: number) => {
      const intervalMs = time - previous;
      const next = stepSpring(state, target, intervalMs, spring);
      previous = time;
      state = next;
      const alive = next.done
        ? onFrame(target, 0, intervalMs)
        : onFrame(next.position, next.velocity, intervalMs);
      if (!alive || next.done) resolve();
      else window.requestAnimationFrame(frame);
    };
    window.requestAnimationFrame(frame);
  });

// Scene diagnostics ---------------------------------------------------------

/** A host's rendered transform as a 4×4 matrix, plus its opacity. */
interface Pose {
  readonly matrix: readonly number[];
  readonly opacity: number;
}

class SceneDiagnostics {
  readonly warned = new WeakSet<object>();
  readonly timings = new WeakMap<
    MutableOriginOperation,
    {
      start: number;
      preparationMs: number;
      springFrames: number;
      maxFrameMs: number;
    }
  >();
}

/** Read a visible host's rendered pose; `null` if hidden or unreadable. */
const poseOf = (host: HTMLElement): Pose | null => {
  const style = getComputedStyle(host);
  if (style.visibility === "hidden") return null;
  const matrix = parseMatrix(style.transform);
  const opacity = Number(style.opacity);
  return matrix && Number.isFinite(opacity) ? { matrix, opacity } : null;
};

/** Parse a computed `transform` ("none", matrix() or matrix3d()). */
const parseMatrix = (transform: string): number[] | null => {
  if (!transform || transform === "none")
    return [1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1];
  const values = /^matrix(3d)?\(([^)]*)\)$/.exec(transform);
  if (!values) return null;
  const numbers = values[2]!.split(",").map(Number);
  if (numbers.some((value) => !Number.isFinite(value))) return null;
  if (values[1]) return numbers.length === 16 ? numbers : null;
  if (numbers.length !== 6) return null;
  const [a, b, c, d, e, f] = numbers as [
    number,
    number,
    number,
    number,
    number,
    number,
  ];
  return [a, b, 0, 0, c, d, 0, 0, 0, 0, 1, 0, e, f, 0, 1];
};

/** Equal within half a pixel of translation and 1% of anything else. */
const posesMatch = (a: Pose, b: Pose): boolean =>
  Math.abs(a.opacity - b.opacity) <= 0.01 &&
  a.matrix.every((value, index) => {
    const tolerance = index === 12 || index === 13 || index === 14 ? 0.5 : 0.01;
    return Math.abs(value - b.matrix[index]!) <= tolerance;
  });

// Scene ---------------------------------------------------------------------

/** An operation's outcome, shared by every `finish()` call for it. */
interface Settlement {
  readonly promise: Promise<boolean>;
  readonly resolve: (committed: boolean) => void;
  readonly reject: (reason: unknown) => void;
  /** Releases so far; only the latest one may finalize the operation. */
  releases: number;
}

const createSettlement = (): Settlement => {
  let resolve!: Settlement["resolve"];
  let reject!: Settlement["reject"];
  const promise = new Promise<boolean>((onResolve, onReject) => {
    resolve = onResolve;
    reject = onReject;
  });
  return { promise, resolve, reject, releases: 0 };
};

/** Imperative controller for one operation, returned by `Scene.begin()`. */
class OperationHandle implements OriginOperationHandle {
  readonly id: number;
  readonly originKey: string;
  readonly targetKey: string;
  readonly startProgress: number;

  constructor(
    private readonly scene: Scene,
    /** Kept after the graph drops it, so `intent` stays readable. */
    private readonly operation: MutableOriginOperation,
    /** The target at creation; later edge rewrites do not change it. */
    targetKey: string,
  ) {
    markRaw(this);
    this.id = operation.id;
    this.originKey = operation.originKey;
    this.targetKey = targetKey;
    this.startProgress = operation.startProgress;
  }

  get intent(): OriginOperationIntent {
    return this.operation.intent;
  }

  update(progress: number, velocity = 0): void {
    this.scene.graph.update(this.id, progress, velocity);
  }

  finish(options?: OriginFinishOptions): Promise<boolean> {
    return this.scene.finish(this.operation, options);
  }

  async cancel(options?: Pick<OriginFinishOptions, "animate">): Promise<void> {
    await this.scene.finish(this.operation, {
      commit: false,
      animate: options?.animate,
    });
  }
}

/**
 * One independent scene: the {@link SceneGraph} model plus the timing around
 * it — waiting for Vue to mount targets, measuring hosts, and settling
 * released operations with a spring.
 */
class Scene implements OriginScene {
  /** @internal */
  readonly graph: SceneGraph;
  readonly lastTransition = shallowRef<OriginTransitionTiming | null>(null);
  private readonly debug?: SceneDiagnostics;
  readonly nodes: ComputedRef<readonly OriginSceneNode[]>;
  readonly operations: ComputedRef<readonly OriginOperation[]>;
  readonly roots: SceneGraph["roots"];

  /** DOM registered by the renderer, used only for measurement. */
  private readonly hosts = new Map<string, HTMLElement>();
  private container: HTMLElement | null = null;
  private resizeObserver: ResizeObserver | null = null;
  /**
   * Scene-container bounds, or the browser window before mounting. Cached and
   * refreshed on resize and whenever an operation begins, so compositing
   * never forces layout.
   */
  private readonly viewport = shallowRef<OriginRect>(windowRect());
  /** The one shared outcome of each operation, however often it is released. */
  private readonly settlements = new WeakMap<
    MutableOriginOperation,
    Settlement
  >();
  /**
   * One memoized public snapshot per node, so beginning or finishing an
   * operation re-renders only the hosts it involves, however many pages are
   * retained.
   */
  private readonly snapshots = new WeakMap<
    SceneNodeRecord,
    ComputedRef<OriginSceneNode>
  >();
  /**
   * One memoized effect set per operation. It recomputes only when that
   * operation's progress, phase, intent, rects, or the viewport change, so
   * nodes sharing an edge do not evaluate its choreography again.
   */
  private readonly effectSets = new WeakMap<
    MutableOriginOperation,
    ComputedRef<OriginEffectSet>
  >();

  constructor(options: CreateOriginSceneOptions) {
    // Never proxy the scene: its methods rely on raw internal state.
    markRaw(this);
    if (options.debug) this.debug = new SceneDiagnostics();
    this.graph = new SceneGraph(
      Array.isArray(options.initial) ? options.initial : [options.initial],
      (operation, committed) => this.conclude(operation, committed),
    );
    this.roots = this.graph.roots;
    this.nodes = computed(() =>
      [...this.graph.nodes.values()].map((node) => this.snapshotOf(node)),
    );
    this.operations = computed(() =>
      [...this.graph.operations.values()].filter(
        (operation) => operation.phase !== "finished",
      ),
    );
  }

  /** A node's public snapshot: the same object until the node changes. */
  private snapshotOf(node: SceneNodeRecord): OriginSceneNode {
    let snapshot = this.snapshots.get(node);
    if (!snapshot) {
      snapshot = computed(() => ({
        ...node,
        history: this.graph.historyOf(node).map((entry) => entry.view),
      }));
      this.snapshots.set(node, snapshot);
    }
    return snapshot.value;
  }

  contextFor(nodeKey: string): OriginContext {
    return this.graph.contextFor(nodeKey);
  }

  async begin(
    originKey: string,
    action: OriginAction,
  ): Promise<OriginOperationHandle> {
    const start = this.debug ? performance.now() : 0;
    if (this.container) this.refreshViewport();
    // Only a scene at rest has a pose the new operation must continue from.
    const poses =
      this.debug &&
      !this.debug.warned.has(action.choreography) &&
      this.operations.value.length === 0
        ? this.capturePoses()
        : null;
    // Choreographies that never read host rects opt out of measuring, which
    // would otherwise force the new target's style and layout in script.
    const measures = action.choreography.measure !== false;
    const operation = this.graph.begin(
      originKey,
      action,
      measures ? this.measure(originKey) : undefined,
    );
    const { targetKey } = operation;

    // Let Vue mount the target before measuring it. Gesture recognizers
    // buffer pointer progress while this short preparation step is pending.
    await nextTick();
    if (measures) operation.targetRect = this.measure(targetKey);
    operation.phase = "interactive";
    if (poses) this.warnOnJump(poses, operation);
    this.debug?.timings.set(operation, {
      start,
      preparationMs: performance.now() - start,
      springFrames: 0,
      maxFrameMs: 0,
    });
    return new OperationHandle(this, operation, targetKey);
  }

  async perform(originKey: string, action: OriginAction): Promise<boolean> {
    const handle = await this.begin(originKey, action);
    return handle.finish({ commit: true });
  }

  /**
   * Fix an operation's outcome, settle it, and rewrite the graph.
   *
   * Calling `update()` while an operation settles "catches" it: the spring
   * stops and progress is under control again, until a later `finish()`
   * decides. Every `finish()` of one operation resolves with its single final
   * outcome, whichever release or other operation decided it.
   *
   * @internal Called through {@link OperationHandle}.
   */
  finish(
    operation: MutableOriginOperation,
    options: OriginFinishOptions = {},
  ): Promise<boolean> {
    const settlement = this.settlementOf(operation);
    if (operation.phase !== "finished")
      this.release(operation, settlement, options).catch(settlement.reject);
    return settlement.promise;
  }

  private async release(
    operation: MutableOriginOperation,
    settlement: Settlement,
    options: OriginFinishOptions,
  ): Promise<void> {
    // The outcome is fixed at release, so the target can originate another
    // operation while this one is only visually settling.
    const commit = shouldCommit(operation, options);
    operation.intent = commit ? "commit" : "cancel";
    operation.phase = "settling";
    const release = ++settlement.releases;
    const current = () =>
      settlement.releases === release && operation.phase === "settling";
    await this.settle(
      operation,
      commit ? 1 : 0,
      options.animate ?? true,
      current,
    );
    // Caught by update(), released again, or finalized by another operation.
    if (!current()) return;
    if (commit) this.graph.commit(operation.id);
    else this.graph.cancel(operation.id);
  }

  private settlementOf(operation: MutableOriginOperation): Settlement {
    let settlement = this.settlements.get(operation);
    if (!settlement) {
      settlement = createSettlement();
      this.settlements.set(operation, settlement);
    }
    return settlement;
  }

  /** The graph finalized an operation: resolve every release of it. */
  private conclude(
    operation: MutableOriginOperation,
    committed: boolean,
  ): void {
    this.settlementOf(operation).resolve(committed);
    const timing = this.debug?.timings.get(operation);
    if (!timing) return;
    const { start, ...metrics } = timing;
    this.lastTransition.value = {
      operationId: operation.id,
      committed,
      durationMs: performance.now() - start,
      ...metrics,
    };
  }

  registerElement(nodeKey: string, element: HTMLElement | null): void {
    if (element) this.hosts.set(nodeKey, element);
    else this.hosts.delete(nodeKey);
  }

  registerContainer(element: HTMLElement | null): void {
    if (element === this.container) return;
    this.resizeObserver?.disconnect();
    this.resizeObserver = null;
    this.container = element;
    if (!element) return;
    this.refreshViewport();
    if (typeof ResizeObserver !== "undefined") {
      this.resizeObserver = new ResizeObserver(() => this.refreshViewport());
      this.resizeObserver.observe(element);
    }
  }

  styleForNode(nodeKey: string): CSSProperties {
    return composeNodeStyle(this.graph, nodeKey, this.effectsOf);
  }

  isNodeInteractive(nodeKey: string): boolean {
    return this.graph.isInteractive(nodeKey);
  }

  /**
   * Move an operation to 0 or 1, animated unless motion is disabled. The
   * spring stops early once `current()` reports the release was caught or
   * superseded.
   */
  private async settle(
    operation: MutableOriginOperation,
    target: 0 | 1,
    animate: boolean,
    current: () => boolean,
  ) {
    if (!animate || prefersReducedMotion()) {
      operation.progress = target;
      operation.overshoot = 0;
      operation.velocity = 0;
      return;
    }
    // Start from the raw position so a rubber-banded drag springs back
    // continuously instead of snapping its overshoot away.
    const from = {
      position: operation.progress + operation.overshoot,
      velocity: operation.velocity,
    };
    const timing = this.debug?.timings.get(operation);
    await runSpring(
      from,
      target,
      (position, velocity, intervalMs) => {
        if (!current()) return false;
        if (timing) {
          timing.springFrames++;
          timing.maxFrameMs = Math.max(timing.maxFrameMs, intervalMs);
        }
        operation.progress = clamp01(position);
        operation.overshoot = position - operation.progress;
        operation.velocity = velocity;
        return true;
      },
      operation.choreography.spring,
    );
  }

  /** Debug only: each visible host's rendered transform and opacity. */
  private capturePoses(): Map<string, Pose> {
    const poses = new Map<string, Pose>();
    for (const [key, host] of this.hosts) {
      const pose = poseOf(host);
      if (pose) poses.set(key, pose);
    }
    return poses;
  }

  /**
   * Debug only: warn when an operation's first frame moved a node that
   * was visibly at rest, the one-frame "pop" of mismatched choreographies.
   */
  private warnOnJump(
    before: Map<string, Pose>,
    operation: MutableOriginOperation,
  ) {
    const { choreography } = operation;
    if (!this.debug || this.debug.warned.has(choreography)) return;
    for (const [key, pose] of before) {
      const host = this.hosts.get(key);
      const after = host && poseOf(host);
      if (!after || posesMatch(pose, after)) continue;
      this.debug.warned.add(choreography);
      warn(
        `"${choreography.name ?? "anonymous"}" moved node "${key}" on its ` +
          "first frame. At progress 0 its effects should match the pose the " +
          "scene was resting in, usually the previous choreography at " +
          "progress 1; otherwise the view jumps.",
      );
      return;
    }
  }

  private measure(nodeKey: string): OriginRect | undefined {
    const host = this.hosts.get(nodeKey);
    return host ? measureRect(host) : undefined;
  }

  /** Re-measure the container, replacing the cached rect only on change. */
  private refreshViewport(): void {
    const next = this.container ? measureRect(this.container) : windowRect();
    const current = this.viewport.value;
    if (
      next.top !== current.top ||
      next.left !== current.left ||
      next.width !== current.width ||
      next.height !== current.height
    )
      this.viewport.value = next;
  }

  private readonly effectsOf = (
    operation: MutableOriginOperation,
  ): OriginEffectSet => {
    let effects = this.effectSets.get(operation);
    if (!effects) {
      effects = computed(() =>
        operation.choreography.effects({
          progress: operation.progress,
          overshoot: operation.overshoot,
          velocity: operation.velocity,
          phase: operation.phase,
          intent: operation.intent,
          originRect: operation.originRect,
          targetRect: operation.targetRect,
          viewport: this.viewport.value,
        }),
      );
      this.effectSets.set(operation, effects);
    }
    return effects.value;
  };
}

/**
 * Create one independent scene/history context.
 *
 * The implementation stores nodes flat. Operation edges describe how their
 * visual effects compose, but a Vue component never moves to a different VNode
 * parent as edges are added or removed. This is what preserves component state
 * while X→Y and Y→Z overlap.
 *
 * @param options - Initial root view recipe or recipes.
 * @returns A self-contained reactive scene. Render it through `OriginScene`.
 *
 * @example
 * ```ts
 * const scene = createOriginScene({
 *   initial: originView(HomeView, undefined, { key: "home" }),
 * });
 * ```
 */
export function createOriginScene(
  options: CreateOriginSceneOptions,
): OriginScene {
  return new Scene(options);
}

// Node-scoped access --------------------------------------------------------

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
 * Injection key used by the internal scene-node host to establish origin
 * ownership for descendant components.
 *
 * Application code normally calls {@link useOrigin} instead of injecting this
 * key directly.
 *
 * @internal
 */
export const originNodeScopeKey: InjectionKey<OriginNodeScope> =
  Symbol("origin-node-scope");

/**
 * Access the scene from the component that owns an interaction declaration.
 *
 * There is deliberately no `activeView`: the injected node is the origin
 * because this component is where the event or application action occurred.
 *
 * @returns Node-scoped scene state and operation controls.
 * @throws If called outside a component rendered by `OriginScene`.
 *
 * @example
 * ```ts
 * const origin = useOrigin();
 *
 * function openProfile() {
 *   return origin.perform(
 *     forward(originView(ProfileView), slideLeft),
 *   );
 * }
 * ```
 */
export function useOrigin(): UseOrigin {
  const scope = inject(originNodeScopeKey);
  if (!scope)
    throw new OriginSceneError(
      "outside-scene",
      "useOrigin() must be called inside an <OriginScene> view.",
    );

  const { scene, nodeKey } = scope;
  const context = computed(() => scene.contextFor(nodeKey));

  return {
    nodeKey,
    scene,
    context,
    view: computed(() => context.value.view),
    previous: computed(() => context.value.previous),
    canGoBack: computed(() => context.value.canGoBack),
    begin: (action) => scene.begin(nodeKey, action),
    perform: (action) => scene.perform(nodeKey, action),
  };
}
