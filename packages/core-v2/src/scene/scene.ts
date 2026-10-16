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
  type OriginOperationIntent,
  type OriginOperationPhase,
} from "../choreography";
import type { OriginAction, OriginView } from "../navigation";
import {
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

const STIFFNESS = 280;
const DAMPING = 30;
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
): SpringState & { readonly done: boolean } => {
  const elapsed = clamp(elapsedMs / 1000, MIN_FRAME, MAX_FRAME);
  const iterations = Math.max(1, Math.ceil(elapsed / STEP));
  const dt = elapsed / iterations;
  let { position, velocity } = state;
  for (let index = 0; index < iterations; index += 1) {
    const acceleration = (target - position) * STIFFNESS - velocity * DAMPING;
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
 * Every reported progress is clamped to `0..1`; the final frame reports
 * exactly `target` with zero velocity.
 */
export const runSpring = (
  from: SpringState,
  target: number,
  onFrame: (progress: number, velocity: number) => boolean,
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
      const next = stepSpring(state, target, time - previous);
      previous = time;
      state = next;
      const alive = next.done
        ? onFrame(target, 0)
        : onFrame(clamp01(next.position), next.velocity);
      if (!alive || next.done) resolve();
      else window.requestAnimationFrame(frame);
    };
    window.requestAnimationFrame(frame);
  });

// Scene ---------------------------------------------------------------------

/** Imperative controller for one operation, returned by `Scene.begin()`. */
class OperationHandle implements OriginOperationHandle {
  readonly id: number;
  readonly originKey: string;
  readonly targetKey: string;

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
  }

  get intent(): OriginOperationIntent {
    return this.operation.intent;
  }

  update(progress: number, velocity = 0): void {
    this.scene.graph.update(this.id, progress, velocity);
  }

  finish(options?: OriginFinishOptions): Promise<boolean> {
    return this.scene.finish(this.id, options);
  }

  async cancel(options?: Pick<OriginFinishOptions, "animate">): Promise<void> {
    await this.scene.finish(this.id, {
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
  /**
   * One memoized effect set per operation. It recomputes only when that
   * operation's progress, phase, intent, rects, or the viewport change, so
   * nodes sharing an edge do not evaluate its choreography again.
   */
  /** The latest release (finish call) of each operation. */
  private readonly releases = new WeakMap<MutableOriginOperation, object>();
  /** Final outcome of each operation, once a release has decided it. */
  private readonly outcomes = new WeakMap<MutableOriginOperation, boolean>();
  /** Interrupted releases waiting for a later release to decide. */
  private readonly waiters = new WeakMap<
    MutableOriginOperation,
    Array<(committed: boolean) => void>
  >();
  private readonly effectSets = new WeakMap<
    MutableOriginOperation,
    ComputedRef<OriginEffectSet>
  >();

  constructor(options: CreateOriginSceneOptions) {
    // Never proxy the scene: its methods rely on raw internal state.
    markRaw(this);
    this.graph = new SceneGraph(
      Array.isArray(options.initial) ? options.initial : [options.initial],
    );
    this.roots = this.graph.roots;
    this.nodes = computed(() =>
      [...this.graph.nodes.values()].map((node) => ({
        ...node,
        history: this.graph.historyOf(node).map((entry) => entry.view),
      })),
    );
    this.operations = computed(() =>
      [...this.graph.operations.values()].filter(
        (operation) => operation.phase !== "finished",
      ),
    );
  }

  contextFor(nodeKey: string): OriginContext {
    return this.graph.contextFor(nodeKey);
  }

  async begin(
    originKey: string,
    action: OriginAction,
  ): Promise<OriginOperationHandle> {
    if (this.container) this.refreshViewport();
    const operation = this.graph.begin(
      originKey,
      action,
      this.measure(originKey),
    );
    const { targetKey } = operation;

    // Let Vue mount the target before measuring it. Gesture recognizers
    // buffer pointer progress while this short preparation step is pending.
    await nextTick();
    operation.targetRect = this.measure(targetKey);
    operation.phase = "interactive";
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
   * stops and progress is under control again. A later `finish()` then
   * decides the outcome; every earlier, interrupted `finish()` resolves with
   * that final outcome instead of applying its own.
   *
   * @internal Called through {@link OperationHandle}.
   */
  finish(id: number, options: OriginFinishOptions = {}): Promise<boolean> {
    const operation = this.graph.operation(id);
    if (!operation) return Promise.resolve(false);
    if (operation.phase === "finished")
      return Promise.resolve(operation.intent === "commit");
    const release = {};
    this.releases.set(operation, release);
    return this.release(operation, release, options);
  }

  private async release(
    operation: MutableOriginOperation,
    release: object,
    options: OriginFinishOptions,
  ): Promise<boolean> {
    // The outcome is fixed at release, so the target can originate another
    // operation while this one is only visually settling.
    const commit = shouldCommit(operation, options);
    operation.intent = commit ? "commit" : "cancel";
    operation.phase = "settling";
    const current = () =>
      this.releases.get(operation) === release &&
      operation.phase === "settling";
    await this.settle(
      operation,
      commit ? 1 : 0,
      options.animate ?? true,
      current,
    );

    // Another release already decided this operation.
    const decided = this.outcomes.get(operation);
    if (decided !== undefined) return decided;
    // A later operation may already have finalized this edge.
    const finished = (operation.phase as OriginOperationPhase) === "finished";
    if (!this.graph.operation(operation.id) || finished)
      return this.decide(
        operation,
        finished ? operation.intent === "commit" : commit,
      );
    // Caught by update() or superseded by a later finish(): wait for the
    // release that decides.
    if (!current())
      return new Promise<boolean>((resolve) =>
        this.waiters.set(operation, [
          ...(this.waiters.get(operation) ?? []),
          resolve,
        ]),
      );

    return this.decide(
      operation,
      commit
        ? this.graph.commit(operation.id)
        : (this.graph.cancel(operation.id), false),
    );
  }

  /** Record an operation's final outcome and settle interrupted releases. */
  private decide(operation: MutableOriginOperation, committed: boolean) {
    this.outcomes.set(operation, committed);
    for (const resolve of this.waiters.get(operation) ?? []) resolve(committed);
    this.waiters.delete(operation);
    return committed;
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
      operation.velocity = 0;
      return;
    }
    const from = { position: operation.progress, velocity: operation.velocity };
    await runSpring(from, target, (progress, velocity) => {
      if (!this.graph.operation(operation.id) || !current()) return false;
      operation.progress = progress;
      operation.velocity = velocity;
      return true;
    });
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
