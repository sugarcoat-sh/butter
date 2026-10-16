import type { CSSProperties } from "vue";
import { composeEffects, normalizedEffect } from "../choreography/compose";
import type { OriginEffect, OriginEffectSet } from "../choreography/types";
import type { OriginRect } from "../shared/geometry";
import type { SceneGraph, SceneNodeRecord } from "./graph";
import type { MutableOriginOperation } from "./types";

/*
 * Presentation of scene nodes: how operation edges compose into each node
 * host's inline style, and which nodes accept input. Read-only over the graph.
 */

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

function effectSetFor(
  operation: MutableOriginOperation,
  viewport: OriginRect,
): OriginEffectSet {
  return operation.choreography.effects({
    progress: operation.progress,
    velocity: operation.velocity,
    phase: operation.phase,
    intent: operation.intent,
    originRect: operation.originRect,
    targetRect: operation.targetRect,
    viewport,
  });
}

/** Incoming edges positioning `node`, from the node outward to its root. */
function incomingChain(graph: SceneGraph, node: SceneNodeRecord) {
  const chain: MutableOriginOperation[] = [];
  const visited = new Set<string>();
  let current: SceneNodeRecord | undefined = node;
  while (current && !visited.has(current.key)) {
    visited.add(current.key);
    const incoming = graph.incomingOf(current);
    if (!incoming) break;
    chain.push(incoming);
    current = graph.node(incoming.originKey);
  }
  return chain;
}

/**
 * Effect layers applied to a node, ordered outermost frame first.
 *
 * A node inherits the frame and target effects of every edge on its incoming
 * chain, then adds the frame and source effects of the edge it originates.
 * Ancestors' source effects are intentionally excluded: only the initiating
 * component receives the source side of an operation.
 */
function effectLayers(
  graph: SceneGraph,
  node: SceneNodeRecord,
  viewport: () => OriginRect,
): OriginEffect[] {
  const chain = incomingChain(graph, node);
  // Evaluate choreographies node-first, then apply them outermost-first.
  const effectSets = chain.map((operation) =>
    effectSetFor(operation, viewport()),
  );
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
    const effects = effectSetFor(outgoing, viewport());
    layers.push(
      normalizedEffect(effects.frame),
      normalizedEffect(effects.source),
    );
  }
  return layers;
}

/**
 * Whether a node should currently receive input.
 *
 * Parked and exposed entries are inert. A target being cancelled is already
 * scheduled to disappear, and a source settling toward commit has ceded new
 * interactions to its target. This is node-local fate, not a global "active
 * view".
 */
export function isNodeInteractive(graph: SceneGraph, nodeKey: string): boolean {
  const node = graph.node(nodeKey);
  if (!node || node.state === "parked" || node.state === "exposed")
    return false;
  if (graph.incomingOf(node)?.intent === "cancel") return false;
  return graph.liveOutgoingOf(nodeKey)?.intent !== "commit";
}

/**
 * Collapse every effect layer applied to a node into its host's inline style.
 *
 * @param viewport - Measures the scene bounds supplied to choreographies.
 */
export function styleForNode(
  graph: SceneGraph,
  nodeKey: string,
  viewport: () => OriginRect,
): CSSProperties {
  const node = graph.node(nodeKey);
  if (!node) return {};

  // Measure the scene at most once, and only when an edge needs it.
  let measured: OriginRect | undefined;
  const lazyViewport = () => (measured ??= viewport());
  const { style, layer } = composeEffects(
    effectLayers(graph, node, lazyViewport),
    NODE_BASE_STYLE,
  );
  style.zIndex = Z_INDEX_BASE + layer * Z_INDEX_PER_LAYER + node.sequence;
  style.pointerEvents = isNodeInteractive(graph, nodeKey) ? "auto" : "none";
  if (node.state === "parked") {
    // Parked entries remain mounted in their original flat hosts. Keeping the
    // DOM preserves local component state and nested scroll positions, while
    // visibility/inert handling removes them from presentation.
    style.visibility = "hidden";
    style.contentVisibility = "hidden";
  }
  return style;
}
