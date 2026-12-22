import {
  computed,
  markRaw,
  nextTick,
  shallowRef,
  type ComputedRef,
  type CSSProperties,
} from "vue";
import type { OriginEffectSet, OriginOperationIntent } from "../choreography";
import type { OriginAction } from "../navigation";
import { shouldCommit } from "../release";
import {
  clamp01,
  measureRect,
  prefersReducedMotion,
  windowRect,
  type OriginRect,
} from "../shared";
import { composeNodeStyle } from "./compositor";
import { SceneDiagnostics } from "./diagnostics";
import { isLive, SceneGraph, type SceneNodeRecord } from "./graph";
import { runSpring } from "./spring";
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
    if (options.debug)
      this.debug = new SceneDiagnostics(this.hosts, this.lastTransition);
    this.graph = new SceneGraph(
      Array.isArray(options.initial) ? options.initial : [options.initial],
      (operation, committed) => this.conclude(operation, committed),
    );
    this.roots = this.graph.roots;
    this.nodes = computed(() =>
      [...this.graph.nodes.values()].map((node) => this.snapshotOf(node)),
    );
    this.operations = computed(() =>
      [...this.graph.operations.values()].filter(isLive),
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
    const began = this.debug?.begin(
      action.choreography,
      this.operations.value.length === 0,
    );
    if (this.container) this.refreshViewport();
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
    // Unless its nodes went away while the target mounted.
    if (operation.phase === "preparing") operation.phase = "interactive";
    began?.(operation);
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
    if (isLive(operation))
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
    const commit = options.commit ?? shouldCommit(operation);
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
    this.debug?.conclude(operation, committed);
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
    await runSpring(
      from,
      target,
      (position, velocity, intervalMs) => {
        if (!current()) return false;
        this.debug?.springFrame(operation, intervalMs);
        operation.progress = clamp01(position);
        operation.overshoot = position - operation.progress;
        operation.velocity = velocity;
        return true;
      },
      operation.choreography.spring,
    );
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
