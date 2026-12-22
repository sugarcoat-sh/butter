import { toValue } from "vue";
import type { OriginRect } from "../shared";
import type {
  OriginGestureDirection,
  OriginGestureDistance,
  OriginGestureEdge,
  OriginGesturePoint,
  OriginGestureProgressDistance,
  OriginGestureScroller,
} from "./types";

/*
 * Directions, points, lengths, and edges, relative to a gesture host.
 */

export const isHorizontal = (direction: OriginGestureDirection): boolean => {
  return direction === "left" || direction === "right";
};

/** Component of a movement `(dx, dy)` along `direction`. */
export const directedDistance = (
  direction: OriginGestureDirection,
  dx: number,
  dy: number,
): number => {
  switch (direction) {
    case "left":
      return -dx;
    case "right":
      return dx;
    case "up":
      return -dy;
    case "down":
      return dy;
  }
};

/** Absolute movement perpendicular to `direction`. */
export const crossDistance = (
  direction: OriginGestureDirection,
  dx: number,
  dy: number,
): number => {
  return isHorizontal(direction) ? Math.abs(dy) : Math.abs(dx);
};

export const pointOf = (
  event: Pick<PointerEvent, "clientX" | "clientY">,
  bounds: OriginRect,
): OriginGesturePoint => {
  return {
    clientX: event.clientX,
    clientY: event.clientY,
    localX: event.clientX - bounds.left,
    localY: event.clientY - bounds.top,
  };
};

const nonNegative = (value: number) =>
  Number.isFinite(value) ? Math.max(0, value) : 0;

const PIXELS = /^\s*(-?(?:\d+\.?\d*|\.\d+))px\s*$/;
const PERCENT = /^\s*(-?(?:\d+\.?\d*|\.\d+))%\s*$/;

/**
 * Resolve a CSS length against a box with the gesture host's size.
 *
 * Numbers, pixel lengths, and percentages are computed directly. Anything
 * else (`rem`, viewport units, `calc()`, `clamp()`) is measured with a
 * short-lived off-screen box so the browser resolves it exactly. This runs
 * only during pointer-down for edge-constrained definitions.
 */
export const resolveCssDistance = (
  distance: OriginGestureDistance,
  axis: "horizontal" | "vertical",
  host: HTMLElement,
  bounds: OriginRect,
): number => {
  if (typeof distance === "number") return nonNegative(distance);
  const pixels = PIXELS.exec(distance);
  if (pixels) return nonNegative(Number(pixels[1]));
  const percent = PERCENT.exec(distance);
  if (percent) {
    const size = axis === "horizontal" ? bounds.width : bounds.height;
    return nonNegative((Number(percent[1]) / 100) * size);
  }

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
};

/** Movement that counts as full progress, fixed at pointer-down, in pixels. */
export const resolveProgressDistance = (
  distance: OriginGestureProgressDistance | undefined,
  direction: OriginGestureDirection,
  host: HTMLElement,
  bounds: OriginRect,
): number => {
  const horizontal = isHorizontal(direction);
  if (distance === undefined)
    return horizontal ? host.clientWidth : host.clientHeight;
  if (typeof distance === "function") return distance({ host, bounds });
  return resolveCssDistance(
    distance,
    horizontal ? "horizontal" : "vertical",
    host,
    bounds,
  );
};

/** The element `scroller` names, or `null` while it is not mounted. */
export const scrollerElement = (
  scroller: OriginGestureScroller,
  host: HTMLElement | null,
): Element | null =>
  (typeof scroller === "string"
    ? host?.querySelector(scroller)
    : toValue(scroller)) ?? null;

/**
 * Whether `element` is scrolled all the way to `edge`. A scroller that is
 * missing (not yet mounted) counts as at the edge.
 */
export const isAtScrollEdge = (
  element: Element | null,
  edge: OriginGestureEdge,
): boolean => {
  if (!element) return true;
  const { scrollTop, scrollLeft, scrollHeight, scrollWidth } = element;
  const { clientHeight, clientWidth } = element;
  switch (edge) {
    case "top":
      return scrollTop <= 0;
    case "bottom":
      return scrollTop + clientHeight >= scrollHeight - 1;
    case "left":
      return scrollLeft <= 0;
    case "right":
      return scrollLeft + clientWidth >= scrollWidth - 1;
  }
};

/**
 * Whether a `.from.scrollEdge()` gesture may take a touch on `target`. Inside
 * its scroller only at the edge; elsewhere always, as nothing scrolls there.
 */
export const admitsScrollEdge = (
  scroller: Element | null,
  edge: OriginGestureEdge,
  target: Node | null,
): boolean => !scroller?.contains(target) || isAtScrollEdge(scroller, edge);

/** Whether `point` lies within `distance` of one side of the host. */
export const withinEdge = (
  edge: OriginGestureEdge,
  distance: OriginGestureDistance,
  host: HTMLElement,
  bounds: OriginRect,
  point: OriginGesturePoint,
): boolean => {
  const horizontal = edge === "left" || edge === "right";
  const limit = resolveCssDistance(
    distance,
    horizontal ? "horizontal" : "vertical",
    host,
    bounds,
  );
  switch (edge) {
    case "left":
      return point.localX >= 0 && point.localX <= limit;
    case "right":
      return (
        point.localX <= bounds.width && bounds.width - point.localX <= limit
      );
    case "top":
      return point.localY >= 0 && point.localY <= limit;
    case "bottom":
      return (
        point.localY <= bounds.height && bounds.height - point.localY <= limit
      );
  }
};
