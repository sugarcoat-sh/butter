import { computed, nextTick } from "vue";
import type { OriginAction } from "../actions/types";
import { prefersReducedMotion } from "../shared/environment";
import { measureRect, windowRect, type OriginRect } from "../shared/geometry";
import * as compositor from "./compositor";
import { SceneGraph } from "./graph";
import { runSpring } from "./spring";
import {
  beginTransition,
  cancelTransition,
  commitTransition,
  shouldCommit,
  updateTransition,
} from "./transitions";
import type {
  CreateOriginSceneOptions,
  OriginFinishOptions,
  OriginOperation,
  OriginOperationHandle,
  OriginScene,
  OriginSceneNode,
} from "./types";

/** DOM elements registered by the renderer, used only for measurement. */
class SceneElements {
  private readonly hosts = new Map<string, HTMLElement>();
  private container: HTMLElement | null = null;

  registerHost(nodeKey: string, element: HTMLElement | null) {
    if (element) this.hosts.set(nodeKey, element);
    else this.hosts.delete(nodeKey);
  }

  registerContainer(element: HTMLElement | null) {
    this.container = element;
  }

  rectOf(nodeKey: string): OriginRect | undefined {
    const host = this.hosts.get(nodeKey);
    return host ? measureRect(host) : undefined;
  }

  /** Scene-container bounds, or the browser window before mounting. */
  viewport = (): OriginRect =>
    this.container ? measureRect(this.container) : windowRect();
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
  const graph = new SceneGraph(
    Array.isArray(options.initial) ? options.initial : [options.initial],
  );
  const elements = new SceneElements();

  /** Move an operation to 0 or 1, animated unless motion is disabled. */
  async function settle(id: number, target: 0 | 1, animate: boolean) {
    const operation = graph.operation(id);
    if (!operation) return;
    if (!animate || prefersReducedMotion()) {
      operation.progress = target;
      operation.velocity = 0;
      return;
    }
    const from = { position: operation.progress, velocity: operation.velocity };
    await runSpring(from, target, (progress, velocity) => {
      const live = graph.operation(id);
      if (!live) return false;
      live.progress = progress;
      live.velocity = velocity;
      return true;
    });
  }

  async function finish(id: number, options: OriginFinishOptions = {}) {
    const operation = graph.operation(id);
    if (!operation) return false;
    if (operation.phase === "finished") return operation.intent === "commit";

    // The outcome is fixed at release, so the target can originate another
    // operation while this one is only visually settling.
    const commit = shouldCommit(operation, options);
    operation.intent = commit ? "commit" : "cancel";
    operation.phase = "settling";
    await settle(id, commit ? 1 : 0, options.animate ?? true);

    // A later operation may already have finalized this edge.
    if (!graph.operation(id)) return commit;
    if (commit) return commitTransition(graph, id);
    cancelTransition(graph, id);
    return false;
  }

  async function begin(
    originKey: string,
    action: OriginAction,
  ): Promise<OriginOperationHandle> {
    const operation = beginTransition(
      graph,
      originKey,
      action,
      elements.rectOf(originKey),
    );
    const { id, targetKey } = operation;

    // Let Vue mount the target before measuring it. Gesture recognizers
    // buffer pointer progress while this short preparation step is pending.
    await nextTick();
    operation.targetRect = elements.rectOf(targetKey);
    operation.phase = "interactive";

    return {
      id,
      originKey,
      targetKey,
      update: (progress, velocity = 0) =>
        updateTransition(graph, id, progress, velocity),
      finish: (finishOptions) => finish(id, finishOptions),
      cancel: async (cancelOptions) => {
        await finish(id, { commit: false, animate: cancelOptions?.animate });
      },
    };
  }

  async function perform(originKey: string, action: OriginAction) {
    const handle = await begin(originKey, action);
    return handle.finish({ commit: true });
  }

  return {
    nodes: computed(
      () =>
        [...graph.nodes.values()].map((node) => ({
          ...node,
          history: graph.historyOf(node).map((entry) => entry.view),
        })) as readonly OriginSceneNode[],
    ),
    operations: computed(
      () =>
        [...graph.operations.values()].filter(
          (operation) => operation.phase !== "finished",
        ) as readonly OriginOperation[],
    ),
    roots: graph.roots,
    contextFor: (nodeKey) => graph.contextFor(nodeKey),
    begin,
    perform,
    registerElement: (nodeKey, element) =>
      elements.registerHost(nodeKey, element),
    registerContainer: (element) => elements.registerContainer(element),
    styleForNode: (nodeKey) =>
      compositor.styleForNode(graph, nodeKey, elements.viewport),
    isNodeInteractive: (nodeKey) =>
      compositor.isNodeInteractive(graph, nodeKey),
  };
}
