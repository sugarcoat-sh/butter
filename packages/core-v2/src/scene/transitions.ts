import type { OriginAction, OriginHistoryMode } from "../actions/types";
import { clamp01, type OriginRect } from "../shared/geometry";
import type { SceneGraph, SceneNodeRecord } from "./graph";
import type { MutableOriginOperation, OriginFinishOptions } from "./types";

/*
 * Navigation semantics: how operations are created, and how the history and
 * visual graph are rewritten when they commit or cancel. Every function here
 * is synchronous; timing (mounting, measuring, settling) belongs to the scene.
 */

/**
 * Progress at which a release commits when the choreography does not supply
 * its own `commitThreshold`.
 */
export const DEFAULT_COMMIT_THRESHOLD = 0.36;

/**
 * Release velocity (progress units per second) that commits a flick at any
 * progress. Choreographies' `commitVelocity` is not currently consulted.
 */
export const FLICK_COMMIT_VELOCITY = 0.3;

/**
 * Recompute whether a presented node is participating in a live operation.
 * Parked and exposed nodes keep their retained state.
 */
function refreshPresentedState(graph: SceneGraph, node: SceneNodeRecord) {
  if (node.state === "parked" || node.state === "exposed") return;
  const incoming = graph.incomingOf(node);
  node.state =
    (incoming && incoming.phase !== "finished") ||
    graph.liveOutgoingOf(node.key)
      ? "transitioning"
      : "active";
}

function activate(graph: SceneGraph, node: SceneNodeRecord) {
  node.state = "active";
  refreshPresentedState(graph, node);
}

function assertCanOriginate(graph: SceneGraph, originKey: string) {
  const origin = graph.node(originKey);
  if (!origin)
    throw new Error(`Cannot animate from missing origin "${originKey}".`);
  if (origin.state === "parked" || origin.state === "exposed")
    throw new Error(
      `Cannot animate from ${origin.state} origin "${originKey}".`,
    );
  if (graph.liveOutgoingOf(originKey))
    throw new Error(
      `Origin "${originKey}" already has an outgoing operation. ` +
        "A descendant target may start its own operation instead.",
    );
  return origin;
}

/** A retained back target plus a resting edge suspended to reach it. */
interface BackTarget {
  readonly target: SceneNodeRecord;
  readonly suspendedEdge?: MutableOriginOperation;
}

/**
 * Resolve the retained previous entry for a back operation.
 *
 * If the origin's incoming edge comes from that previous entry (a forward push
 * still settling, or a connected resting edge), the edge is collapsed first.
 * Creating a new edge back to its origin would otherwise form X→Y→X.
 * Reciprocal choreographies begin at the same visual endpoints, so this
 * handoff is continuous without remounting either node.
 */
function resolveBackTarget(
  graph: SceneGraph,
  origin: SceneNodeRecord,
): BackTarget {
  const previousKey = origin.previousNodeKey;
  if (!previousKey)
    throw new Error(
      `Cannot go back from origin "${origin.key}" without a previous entry.`,
    );
  const target = graph.node(previousKey);
  if (!target)
    throw new Error(
      `Cannot go back to missing retained entry "${previousKey}".`,
    );

  let suspendedEdge: MutableOriginOperation | undefined;
  const incoming = graph.incomingOf(origin);
  if (incoming?.originKey === target.key) {
    if (incoming.intent !== "commit")
      throw new Error("Cannot go back through an undecided forward operation.");
    if (incoming.phase !== "finished") commitTransition(graph, incoming.id);

    const resting = graph.operation(incoming.id);
    if (resting?.phase === "finished" && resting.choreography.persistAtRest) {
      // Re-root A→page→drawer as A→drawer before adding drawer→page.
      graph.operations.delete(resting.id);
      graph.transferPosition(target, origin);
      target.incomingOperationId = undefined;
      suspendedEdge = resting;
    }
  }

  if (graph.liveOutgoingOf(target.key))
    throw new Error(
      `Retained target "${target.key}" already has an outgoing operation.`,
    );
  if (target.incomingOperationId)
    throw new Error(
      `Retained target "${target.key}" is already transitioning.`,
    );
  return { target, suspendedEdge };
}

/** Create the target node for a push or replace operation. */
function createForwardTarget(
  graph: SceneGraph,
  origin: SceneNodeRecord,
  action: OriginAction,
  history: Exclude<OriginHistoryMode, "back">,
) {
  if (!action.target)
    throw new Error(`A "${history}" operation requires a target view recipe.`);
  // A replacement skips the origin in the retained chain. The origin stays
  // mounted until commit so an interactive replacement can still cancel.
  const previousKey = history === "push" ? origin.key : origin.previousNodeKey;
  return graph.createNode(action.target, previousKey);
}

/**
 * Validate an action and add its operation edge (and, for push/replace, its
 * target node) to the graph. The edge starts in the `preparing` phase.
 *
 * @throws If the origin cannot originate, or the action cannot be resolved.
 */
export function beginTransition(
  graph: SceneGraph,
  originKey: string,
  action: OriginAction,
  originRect: OriginRect | undefined,
): MutableOriginOperation {
  const origin = assertCanOriginate(graph, originKey);
  const history = action.history ?? "push";
  if (action.choreography.persistAtRest && history !== "push")
    throw new Error(
      "persistAtRest choreographies require retained-history push navigation.",
    );

  const { target, suspendedEdge } =
    history === "back"
      ? resolveBackTarget(graph, origin)
      : { target: createForwardTarget(graph, origin, action, history) };

  const operation = graph.createOperation({
    originKey,
    targetKey: target.key,
    entryTargetKey: target.key,
    choreography: action.choreography,
    placement: action.placement ?? "above",
    history,
    originRect,
  });
  target.incomingOperationId = operation.id;
  target.state = "transitioning";
  origin.state = "transitioning";
  if (suspendedEdge) graph.suspendedEdges.set(operation.id, suspendedEdge);
  return operation;
}

/** Apply interactive progress to an unfinished operation. */
export function updateTransition(
  graph: SceneGraph,
  id: number,
  progress: number,
  velocity: number,
): void {
  const operation = graph.operation(id);
  if (!operation || operation.phase === "finished") return;
  operation.progress = clamp01(progress);
  operation.velocity = velocity;
  if (operation.phase !== "preparing") operation.phase = "interactive";
}

/** Decide a release outcome from explicit options or progress/velocity. */
export function shouldCommit(
  operation: MutableOriginOperation,
  options: OriginFinishOptions,
): boolean {
  if (options.commit !== undefined) return options.commit;
  const threshold =
    operation.choreography.commitThreshold ?? DEFAULT_COMMIT_THRESHOLD;
  return (
    operation.progress >= threshold ||
    (operation.progress >= 0 && operation.velocity >= FLICK_COMMIT_VELOCITY)
  );
}

/**
 * Finalize a committed operation.
 *
 * A normal push parks its origin and collapses the temporary visual edge, so
 * the target takes the origin's place in the visual graph. A connected
 * (`persistAtRest`) push keeps the edge at progress 1 and leaves the origin
 * exposed but inert. Replace and back remove the origin.
 *
 * @returns Whether the operation's nodes still existed to be committed.
 */
export function commitTransition(graph: SceneGraph, id: number): boolean {
  const operation = graph.operation(id);
  if (!operation) return false;
  const origin = graph.node(operation.originKey);
  const target = graph.node(operation.targetKey);
  if (!origin || !target) return false;

  if (operation.history === "push" && operation.choreography.persistAtRest) {
    operation.progress = 1;
    operation.velocity = 0;
    operation.intent = "commit";
    operation.phase = "finished";
    origin.state = "exposed";
    activate(graph, target);
    return true;
  }

  graph.transferPosition(origin, target);
  operation.phase = "finished";
  graph.operations.delete(operation.id);
  graph.suspendedEdges.delete(operation.id);

  if (operation.history === "push") {
    origin.incomingOperationId = undefined;
    origin.state = "parked";
  } else {
    // Back pops the current entry; replace discards it in favor of the new
    // target. Both preserve every earlier retained instance.
    graph.removeNode(origin.key);
  }

  activate(graph, target);
  return true;
}

/**
 * Finalize a cancelled operation, restoring the origin.
 *
 * A cancelled back re-parks its retained target, or re-attaches the resting
 * edge it suspended. A cancelled push/replace removes its new target branch.
 */
export function cancelTransition(graph: SceneGraph, id: number): void {
  const operation = graph.operation(id);
  if (!operation) return;
  const origin = graph.node(operation.originKey);
  const target = graph.node(operation.entryTargetKey);
  const suspendedEdge = graph.suspendedEdges.get(id);
  operation.phase = "finished";
  graph.operations.delete(id);
  graph.suspendedEdges.delete(id);

  if (operation.history === "back") {
    if (suspendedEdge && origin && target) {
      // Put the retained page back into its former position, then reconnect
      // the resting page→drawer edge. Both nodes keep their VNodes.
      graph.transferPosition(origin, target);
      graph.operations.set(suspendedEdge.id, suspendedEdge);
      origin.incomingOperationId = suspendedEdge.id;
      target.state = "exposed";
    } else if (target) {
      target.incomingOperationId = undefined;
      target.state = "parked";
    }
  } else {
    graph.removeBranch(operation.entryTargetKey);
  }

  if (origin) activate(graph, origin);
}
