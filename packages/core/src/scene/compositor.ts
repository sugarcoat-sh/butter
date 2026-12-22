import type { CSSProperties } from "vue";
import {
  composeEffects,
  normalizedEffect,
  type OriginEffect,
  type OriginEffectSet,
} from "../choreography";
import type { SceneGraph, SceneNodeRecord } from "./graph";
import type { MutableOriginOperation } from "./types";

/*
 * Compositing: which operations' effects reach a node, and the one inline
 * style they collapse into.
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
