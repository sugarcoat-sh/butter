import {
  computed,
  markRaw,
  nextTick,
  reactive,
  shallowReactive,
  shallowRef,
  type Component,
  type CSSProperties,
} from "vue";
import { normalizedEffect } from "./motion";
import type {
  MutableOriginOperation,
  OriginAction,
  OriginChoreographyContext,
  OriginContext,
  OriginEffect,
  OriginEffectSet,
  OriginFinishOptions,
  OriginOperation,
  OriginOperationHandle,
  OriginRect,
  OriginScene,
  OriginSceneNode,
  OriginSceneNodeState,
  OriginView,
} from "./types";

interface SceneNodeState {
  key: string;
  sequence: number;
  view: OriginView;
  previousNodeKey?: string;
  state: OriginSceneNodeState;
  incomingOperationId?: number;
}

/** Options used to create an independent origin scene. */
export interface CreateOriginSceneOptions {
  /**
   * One initial root recipe, or several independent roots rendered in the same
   * flat scene. Most applications begin with one root.
   */
  initial: OriginView | readonly OriginView[];
}

/** Optional developer-facing metadata for an {@link OriginView} recipe. */
export interface OriginViewOptions {
  /**
   * Stable recipe identity used in diagnostics and generated node-key prefixes.
   * It does not preserve or reuse a mounted Vue component instance.
   */
  key?: string;
  /** Human-readable label used by inspectors and DOM data attributes. */
  name?: string;
}

let viewSequence = 0;

/**
 * Turn a component and props into a lightweight, reusable view recipe.
 *
 * Components are marked raw so Vue never attempts to proxy their definitions
 * when recipes are placed in reactive scene/history structures.
 *
 * @typeParam Props - Props passed to the component when the recipe is mounted.
 * @param component - Vue component definition to mount.
 * @param props - Props captured by the recipe.
 * @param options - Optional recipe identity and diagnostic name.
 * @returns An immutable, reusable component recipe. It is not a Vue instance.
 *
 * @example
 * ```ts
 * const profile = originView(
 *   ProfileView,
 *   { userId: "42" },
 *   { key: "profile-42", name: "Profile" },
 * );
 * ```
 */
export function originView<
  Props extends Record<string, unknown> = Record<string, unknown>,
>(
  component: Component,
  props?: Props,
  options: OriginViewOptions = {},
): OriginView<Props> {
  const inferredName =
    options.name ??
    (typeof component === "object" && "name" in component
      ? String(component.name)
      : undefined);
  return markRaw({
    component: markRaw(component),
    props,
    key: options.key ?? `${inferredName ?? "view"}-${++viewSequence}`,
    name: inferredName,
  });
}

function clamp(value: number) {
  return Math.max(0, Math.min(1, value));
}

function elementRect(element: HTMLElement | null | undefined) {
  if (!element) return undefined;
  const rect = element.getBoundingClientRect();
  return {
    top: rect.top,
    left: rect.left,
    width: rect.width,
    height: rect.height,
  };
}

function defaultViewport(element: HTMLElement | null): OriginRect {
  return (
    elementRect(element) ?? {
      top: 0,
      left: 0,
      width: typeof window === "undefined" ? 1 : window.innerWidth,
      height: typeof window === "undefined" ? 1 : window.innerHeight,
    }
  );
}

function prefersReducedMotion() {
  return (
    typeof window === "undefined" ||
    !window.requestAnimationFrame ||
    window.matchMedia?.("(prefers-reduced-motion: reduce)").matches
  );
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
  const nodes = shallowReactive(new Map<string, SceneNodeState>());
  const operations = shallowReactive(new Map<number, MutableOriginOperation>());
  /*
   * A close gesture temporarily removes a connected resting edge to avoid a
   * visual cycle (page→drawer→page). If that close is cancelled, this map lets
   * us restore the exact same edge and component instances.
   */
  const suspendedPresentations = new Map<number, MutableOriginOperation>();
  const roots = shallowRef<string[]>([]);
  const elements = new Map<string, HTMLElement>();
  let container: HTMLElement | null = null;
  let nodeSequence = 0;
  let operationSequence = 0;

  function uniqueNodeKey(view: OriginView) {
    return `${view.key ?? view.name ?? "view"}::${++nodeSequence}`;
  }

  function addNode(
    view: OriginView,
    previousNodeKey?: string,
    incomingOperationId?: number,
  ) {
    const node: SceneNodeState = shallowReactive({
      key: uniqueNodeKey(view),
      sequence: nodeSequence,
      view: markRaw(view),
      previousNodeKey,
      state: incomingOperationId ? "transitioning" : "active",
      incomingOperationId,
    });
    nodes.set(node.key, node);
    return node;
  }

  const initialViews = Array.isArray(options.initial)
    ? options.initial
    : [options.initial];
  for (const initial of initialViews) {
    const node = addNode(initial);
    roots.value = [...roots.value, node.key];
  }

  function historyNodesFor(node: SceneNodeState) {
    const history: SceneNodeState[] = [];
    const visited = new Set<string>([node.key]);
    let previousKey = node.previousNodeKey;
    while (previousKey && !visited.has(previousKey)) {
      visited.add(previousKey);
      const previous = nodes.get(previousKey);
      if (!previous) break;
      history.unshift(previous);
      previousKey = previous.previousNodeKey;
    }
    return history;
  }

  function contextFor(nodeKey: string): OriginContext {
    const node = nodes.get(nodeKey);
    if (!node)
      throw new Error(`Origin scene node "${nodeKey}" no longer exists.`);
    const historyNodes = historyNodesFor(node);
    return {
      nodeKey,
      view: node.view,
      canGoBack: Boolean(node.previousNodeKey),
      previous: historyNodes.at(-1)?.view,
      history: historyNodes.map((entry) => entry.view),
    };
  }

  function previousNodeForAction(origin: SceneNodeState, action: OriginAction) {
    switch (action.history ?? "push") {
      case "push":
        return origin.key;
      case "replace":
        // Skip the origin in the retained chain. The old entry remains mounted
        // until commit so an interactive replacement can still be cancelled.
        return origin.previousNodeKey;
      case "back":
        return origin.previousNodeKey;
    }
  }

  function operationContext(
    operation: MutableOriginOperation,
  ): OriginChoreographyContext {
    return {
      progress: operation.progress,
      velocity: operation.velocity,
      phase: operation.phase,
      intent: operation.intent,
      originRect: operation.originRect,
      targetRect: operation.targetRect,
      viewport: defaultViewport(container),
    };
  }

  function effectSetFor(operation: MutableOriginOperation): OriginEffectSet {
    return operation.choreography.effects(operationContext(operation));
  }

  /**
   * Return the origin-frame effects inherited by a node. The source effect of
   * an ancestor is intentionally excluded: descendants inherit the target side
   * of an operation, while only the initiating component receives its source
   * side.
   */
  function inheritedEffects(
    nodeKey: string,
    visited = new Set<string>(),
  ): OriginEffect[] {
    if (visited.has(nodeKey)) return [];
    visited.add(nodeKey);

    const node = nodes.get(nodeKey);
    const incoming = node?.incomingOperationId
      ? operations.get(node.incomingOperationId)
      : undefined;
    if (!node || !incoming) return [];

    const effects = effectSetFor(incoming);
    const targetLayer = incoming.placement === "above" ? 1 : -1;
    return [
      ...inheritedEffects(incoming.originKey, visited),
      normalizedEffect(effects.frame),
      normalizedEffect(effects.target, targetLayer),
    ];
  }

  function visualEffects(nodeKey: string) {
    const result = inheritedEffects(nodeKey);
    const outgoing = visualOutgoingFor(nodeKey);
    if (!outgoing) return result;
    const effects = effectSetFor(outgoing);
    return [
      ...result,
      normalizedEffect(effects.frame),
      normalizedEffect(effects.source),
    ];
  }

  function visualOutgoingFor(nodeKey: string) {
    return [...operations.values()].find(
      (operation) => operation.originKey === nodeKey,
    );
  }

  /**
   * Collapse independent effect layers into one host style. Geometry remains
   * composable; arbitrary CSS properties use normal local-last precedence.
   */
  function styleForNode(nodeKey: string): CSSProperties {
    const node = nodes.get(nodeKey);
    if (!node) return {};

    const transforms: string[] = [];
    let opacity = 1;
    let layer = 0;
    /*
     * These rules are compositor invariants rather than visual theming. Keep
     * them inline so a missing optional package stylesheet can never place
     * scene nodes back into normal block/flex flow and vertically stack views.
     */
    const style: CSSProperties = {
      position: "absolute",
      inset: "0",
      width: "100%",
      height: "100%",
      overflow: "hidden",
    };

    for (const effect of visualEffects(nodeKey)) {
      if (effect.transform && effect.transform !== "none")
        transforms.push(effect.transform);
      if (effect.opacity !== undefined) opacity *= effect.opacity;
      layer += effect.layer ?? 0;

      if (effect.style) {
        const effectStyle = effect.style;
        Object.assign(style, effectStyle);
        if (
          typeof effectStyle.transform === "string" &&
          effectStyle.transform !== "none"
        )
          transforms.push(effectStyle.transform);
        if (effectStyle.opacity !== undefined) {
          const numericOpacity = Number(effectStyle.opacity);
          if (Number.isFinite(numericOpacity)) opacity *= numericOpacity;
        }
      }
    }

    // Explicitly assign the composited properties after Object.assign so an
    // individual effect cannot accidentally replace inherited transform work.
    style.transform = transforms.length ? transforms.join(" ") : "none";
    style.opacity = String(clamp(opacity));
    style.zIndex = 1_000_000 + layer * 10_000 + node.sequence;
    style.pointerEvents = isNodeInteractive(nodeKey) ? "auto" : "none";
    if (node.state === "parked") {
      // Parked entries remain mounted in their original flat hosts. Keeping
      // the DOM preserves local component state and nested scroll positions,
      // while visibility/inert handling removes them from presentation.
      style.visibility = "hidden";
      style.contentVisibility = "hidden";
    }
    return style;
  }

  function outgoingFor(nodeKey: string) {
    return [...operations.values()].find(
      (operation) =>
        operation.originKey === nodeKey && operation.phase !== "finished",
    );
  }

  function isNodeInteractive(nodeKey: string) {
    const node = nodes.get(nodeKey);
    if (!node || node.state === "parked" || node.state === "exposed")
      return false;

    // A target being cancelled is already scheduled to disappear. A source
    // settling toward commit has ceded new interactions to the retained scene
    // beneath/above it. This is node-local fate, not a global "active view".
    const incoming = node.incomingOperationId
      ? operations.get(node.incomingOperationId)
      : undefined;
    if (incoming?.intent === "cancel") return false;
    return outgoingFor(nodeKey)?.intent !== "commit";
  }

  function updateOperation(id: number, progress: number, velocity = 0) {
    const operation = operations.get(id);
    if (!operation || operation.phase === "finished") return;
    operation.progress = clamp(progress);
    operation.velocity = velocity;
    if (operation.phase === "preparing") return;
    operation.phase = "interactive";
  }

  function removeNode(nodeKey: string) {
    elements.delete(nodeKey);
    nodes.delete(nodeKey);
    roots.value = roots.value.filter((key) => key !== nodeKey);
  }

  /**
   * Remove a newly created forward branch while leaving the origin and all
   * earlier retained entries untouched.
   */
  function removeRetainedBranch(nodeKey: string, visited = new Set<string>()) {
    if (visited.has(nodeKey)) return;
    visited.add(nodeKey);

    for (const node of [...nodes.values()]) {
      if (node.previousNodeKey === nodeKey)
        removeRetainedBranch(node.key, visited);
    }
    for (const operation of [...operations.values()]) {
      if (
        operation.originKey === nodeKey ||
        operation.targetKey === nodeKey ||
        operation.entryTargetKey === nodeKey
      )
        operations.delete(operation.id);
    }
    removeNode(nodeKey);
  }

  function refreshVisibleState(node: SceneNodeState) {
    if (node.state === "parked" || node.state === "exposed") return;
    const incoming = node.incomingOperationId
      ? operations.get(node.incomingOperationId)
      : undefined;
    node.state =
      (incoming && incoming.phase !== "finished") || outgoingFor(node.key)
        ? "transitioning"
        : "active";
  }

  /**
   * Transfer an operation's visual graph position to its target without moving
   * either Vue VNode. The history chain is intentionally independent from this
   * temporary coordinate graph.
   */
  function spliceVisualTarget(origin: SceneNodeState, target: SceneNodeState) {
    const parentOperation = origin.incomingOperationId
      ? operations.get(origin.incomingOperationId)
      : undefined;
    if (parentOperation) {
      parentOperation.targetKey = target.key;
      target.incomingOperationId = parentOperation.id;
    } else {
      roots.value = roots.value.map((key) =>
        key === origin.key ? target.key : key,
      );
      target.incomingOperationId = undefined;
    }
  }

  /**
   * Finalize a committed operation.
   *
   * A normal push parks its origin and collapses the temporary visual edge.
   * A connected push keeps the edge at progress 1 and leaves the origin
   * exposed but inert. Replace and back remove the origin.
   */
  function commitOperation(id: number) {
    const operation = operations.get(id);
    if (!operation) return false;
    const origin = nodes.get(operation.originKey);
    const target = nodes.get(operation.targetKey);
    if (!origin || !target) return false;

    if (operation.history === "push" && operation.choreography.persistAtRest) {
      operation.progress = 1;
      operation.velocity = 0;
      operation.intent = "commit";
      operation.phase = "finished";
      origin.state = "exposed";
      target.state = "active";
      refreshVisibleState(target);
      return true;
    }

    spliceVisualTarget(origin, target);
    operation.phase = "finished";
    operations.delete(operation.id);
    suspendedPresentations.delete(operation.id);

    if (operation.history === "push") {
      origin.incomingOperationId = undefined;
      origin.state = "parked";
    } else {
      // Back pops the current entry; replace discards it in favor of the new
      // target. Both preserve every earlier retained instance.
      removeNode(origin.key);
    }

    target.state = "active";
    refreshVisibleState(target);
    return true;
  }

  function cancelOperation(id: number) {
    const operation = operations.get(id);
    if (!operation) return;
    const origin = nodes.get(operation.originKey);
    const target = nodes.get(operation.entryTargetKey);
    const suspendedPresentation = suspendedPresentations.get(id);
    operation.phase = "finished";
    operations.delete(id);
    suspendedPresentations.delete(id);

    if (operation.history === "back") {
      if (suspendedPresentation && origin && target) {
        /*
         * Put the retained page back into its former parent/root position, then
         * reconnect the settled page→drawer edge. Both nodes keep their VNodes.
         */
        spliceVisualTarget(origin, target);
        operations.set(suspendedPresentation.id, suspendedPresentation);
        origin.incomingOperationId = suspendedPresentation.id;
        target.state = "exposed";
      } else if (target) {
        target.incomingOperationId = undefined;
        target.state = "parked";
      }
    } else {
      removeRetainedBranch(operation.entryTargetKey);
    }

    if (origin) {
      origin.state = "active";
      refreshVisibleState(origin);
    }
  }

  async function settle(id: number, targetProgress: 0 | 1, animate: boolean) {
    const operation = operations.get(id);
    if (!operation) return;
    if (!animate || prefersReducedMotion()) {
      operation.progress = targetProgress;
      operation.velocity = 0;
      return;
    }

    await new Promise<void>((resolve) => {
      let position = operation.progress;
      let velocity = Math.max(-8, Math.min(8, operation.velocity));
      let previous = performance.now();

      const frame = (time: number) => {
        const live = operations.get(id);
        if (!live) return resolve();

        // A damped spring makes release velocity continuous with pointer motion
        // without imposing a fixed-duration easing on custom choreographies.
        const elapsed = Math.min(
          0.032,
          Math.max(0.001, (time - previous) / 1000),
        );
        previous = time;
        const iterations = Math.max(1, Math.ceil(elapsed / (1 / 120)));
        const dt = elapsed / iterations;
        for (let index = 0; index < iterations; index += 1) {
          const acceleration =
            (targetProgress - position) * 280 - velocity * 30;
          velocity += acceleration * dt;
          position += velocity * dt;
        }

        const done =
          Math.abs(targetProgress - position) < 0.002 &&
          Math.abs(velocity) < 0.02;
        live.progress = done ? targetProgress : clamp(position);
        live.velocity = done ? 0 : velocity;
        if (done) resolve();
        else window.requestAnimationFrame(frame);
      };
      window.requestAnimationFrame(frame);
    });
  }

  async function finishOperation(
    id: number,
    options: OriginFinishOptions = {},
  ) {
    const operation = operations.get(id);
    if (!operation) return false;
    if (operation.phase === "finished") return operation.intent === "commit";

    const threshold = operation.choreography.commitThreshold ?? 0.36;
    // const velocityThreshold = operation.choreography.commitVelocity ?? 0.9;
    const shouldCommit =
      options.commit ??
      (operation.progress >= threshold ||
        (operation.progress >= 0.0 && operation.velocity >= 0.3));
    // operation.velocity >= velocityThreshold));

    // The outcome is known synchronously at release. The target can therefore
    // originate another gesture while this operation is only visually settling.
    operation.intent = shouldCommit ? "commit" : "cancel";
    operation.phase = "settling";
    await settle(id, shouldCommit ? 1 : 0, options.animate ?? true);

    if (!operations.has(id)) return shouldCommit;
    if (shouldCommit) return commitOperation(id);
    cancelOperation(id);
    return false;
  }

  async function begin(
    originKey: string,
    action: OriginAction,
  ): Promise<OriginOperationHandle> {
    const origin = nodes.get(originKey);
    if (!origin)
      throw new Error(`Cannot animate from missing origin "${originKey}".`);
    if (origin.state === "parked" || origin.state === "exposed")
      throw new Error(
        `Cannot animate from ${origin.state} origin "${originKey}".`,
      );
    if (outgoingFor(originKey))
      throw new Error(
        `Origin "${originKey}" already has an outgoing operation. ` +
          "A descendant target may start its own operation instead.",
      );

    const history = action.history ?? "push";
    if (action.choreography.persistAtRest && history !== "push")
      throw new Error(
        "persistAtRest choreographies require retained-history push navigation.",
      );
    let target: SceneNodeState;
    let suspendedPresentation: MutableOriginOperation | undefined;

    if (history === "back") {
      const previousKey = origin.previousNodeKey;
      if (!previousKey)
        throw new Error(
          `Cannot go back from origin "${originKey}" without a previous entry.`,
        );
      const retainedTarget = nodes.get(previousKey);
      if (!retainedTarget)
        throw new Error(
          `Cannot go back to missing retained entry "${previousKey}".`,
        );

      /*
       * If back starts while the immediately preceding forward spring is still
       * settling, collapse that already-committed edge first. Creating a new
       * edge back to its origin would otherwise form X→Y→X. Reciprocal
       * choreographies begin at the same visual endpoints, so this handoff is
       * continuous without remounting either node.
       */
      const incoming = origin.incomingOperationId
        ? operations.get(origin.incomingOperationId)
        : undefined;
      if (incoming?.originKey === retainedTarget.key) {
        if (incoming.intent !== "commit")
          throw new Error(
            "Cannot go back through an undecided forward operation.",
          );
        if (incoming.phase !== "finished") commitOperation(incoming.id);

        const connected = operations.get(incoming.id);
        if (
          connected?.phase === "finished" &&
          connected.choreography.persistAtRest
        ) {
          /*
           * Re-root A→page→drawer as A→drawer before adding drawer→page.
           * The reverse choreography starts at the same visual endpoints.
           */
          operations.delete(connected.id);
          spliceVisualTarget(retainedTarget, origin);
          retainedTarget.incomingOperationId = undefined;
          suspendedPresentation = connected;
        }
      }

      if (outgoingFor(retainedTarget.key))
        throw new Error(
          `Retained target "${retainedTarget.key}" already has an outgoing operation.`,
        );
      if (retainedTarget.incomingOperationId)
        throw new Error(
          `Retained target "${retainedTarget.key}" is already transitioning.`,
        );
      target = retainedTarget;
    } else {
      if (!action.target)
        throw new Error(
          `A "${history}" operation requires a target view recipe.`,
        );
      target = addNode(action.target, previousNodeForAction(origin, action));
    }

    const operationId = ++operationSequence;
    target.incomingOperationId = operationId;
    target.state = "transitioning";
    origin.state = "transitioning";
    const operation = reactive<MutableOriginOperation>({
      id: operationId,
      originKey,
      targetKey: target.key,
      entryTargetKey: target.key,
      choreography: markRaw(action.choreography),
      placement: action.placement ?? "above",
      history,
      progress: 0,
      velocity: 0,
      phase: "preparing",
      intent: "undecided",
      originRect: elementRect(elements.get(originKey)),
    });
    operations.set(operation.id, operation);
    if (suspendedPresentation)
      suspendedPresentations.set(operation.id, suspendedPresentation);

    // Let Vue mount the target before measuring it. Gesture composables buffer
    // pointer progress while this short preparation step is pending.
    await nextTick();
    operation.targetRect = elementRect(elements.get(target.key));
    operation.phase = "interactive";

    return {
      id: operation.id,
      originKey,
      targetKey: target.key,
      update: (progress, velocity) =>
        updateOperation(operation.id, progress, velocity),
      finish: (finishOptions) => finishOperation(operation.id, finishOptions),
      cancel: async (cancelOptions) => {
        await finishOperation(operation.id, {
          commit: false,
          animate: cancelOptions?.animate,
        });
      },
    };
  }

  async function perform(originKey: string, action: OriginAction) {
    const operation = await begin(originKey, action);
    return operation.finish({ commit: true });
  }

  return {
    nodes: computed(
      () =>
        [...nodes.values()].map((node) => ({
          ...node,
          history: historyNodesFor(node).map((entry) => entry.view),
        })) as readonly OriginSceneNode[],
    ),
    operations: computed(
      () =>
        [...operations.values()].filter(
          (operation) => operation.phase !== "finished",
        ) as readonly OriginOperation[],
    ),
    roots,
    contextFor,
    begin,
    perform,
    registerElement(nodeKey, element) {
      if (element) elements.set(nodeKey, element);
      else elements.delete(nodeKey);
    },
    registerContainer(element) {
      container = element;
    },
    styleForNode,
    isNodeInteractive,
  };
}
