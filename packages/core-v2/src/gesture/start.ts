import type { OriginContext } from "../scene/types";
import type { OriginRect } from "../shared/geometry";
import type {
  OriginGestureDistance,
  OriginGesturePoint,
  OriginGestureStart,
} from "./types";

/*
 * Pointer-down admission: which events may begin a gesture at all.
 */

const IGNORED_TARGETS =
  '[data-origin-gesture="ignore"], input, textarea, select, option, [contenteditable="true"]';

/** Form controls and opted-out subtrees never start gestures. */
export function isIgnoredTarget(target: EventTarget | null): boolean {
  return (
    !(target instanceof Element) || Boolean(target.closest(IGNORED_TARGETS))
  );
}

export function pointOf(
  event: Pick<PointerEvent, "clientX" | "clientY">,
  bounds: OriginRect,
): OriginGesturePoint {
  return {
    clientX: event.clientX,
    clientY: event.clientY,
    localX: event.clientX - bounds.left,
    localY: event.clientY - bounds.top,
  };
}

const nonNegative = (value: number) =>
  Number.isFinite(value) ? Math.max(0, value) : 0;

/**
 * Resolve an arbitrary CSS length against a box with the gesture host's size.
 *
 * A short-lived off-screen box lets the browser handle `rem`, viewport units,
 * percentages, `calc()`, and `clamp()` consistently. This runs only during
 * pointer-down for edge-constrained definitions.
 */
function resolveCssDistance(
  distance: OriginGestureDistance,
  axis: "horizontal" | "vertical",
  host: HTMLElement,
  bounds: OriginRect,
): number {
  if (typeof distance === "number") return nonNegative(distance);

  const document = host.ownerDocument;
  if (!document.body) return Math.max(0, Number.parseFloat(distance) || 0);

  const container = document.createElement("div");
  const probe = document.createElement("div");
  Object.assign(container.style, {
    position: "fixed",
    left: "-100000px",
    top: "-100000px",
    width: `${bounds.width}px`,
    height: `${bounds.height}px`,
    visibility: "hidden",
    pointerEvents: "none",
    contain: "strict",
  });
  Object.assign(probe.style, {
    position: "absolute",
    width: axis === "horizontal" ? distance : "0",
    height: axis === "vertical" ? distance : "0",
  });
  container.append(probe);
  document.body.append(container);
  const rect = probe.getBoundingClientRect();
  container.remove();
  return nonNegative(axis === "horizontal" ? rect.width : rect.height);
}

/** Whether a pointer-down satisfies a definition's start policy. */
export function matchesStart(
  start: OriginGestureStart,
  event: PointerEvent,
  host: HTMLElement,
  origin: OriginContext,
  bounds: OriginRect,
): boolean {
  if (start.kind === "anywhere") return true;
  const point = pointOf(event, bounds);
  if (start.kind === "when")
    return start.predicate({ event, origin, host, bounds, point });

  const horizontal = start.edge === "left" || start.edge === "right";
  const distance = resolveCssDistance(
    start.distance,
    horizontal ? "horizontal" : "vertical",
    host,
    bounds,
  );
  switch (start.edge) {
    case "left":
      return point.localX >= 0 && point.localX <= distance;
    case "right":
      return (
        point.localX <= bounds.width && bounds.width - point.localX <= distance
      );
    case "top":
      return point.localY >= 0 && point.localY <= distance;
    case "bottom":
      return (
        point.localY <= bounds.height &&
        bounds.height - point.localY <= distance
      );
  }
}
