import type { OriginGestureDirection } from "./types";

export function isHorizontal(direction: OriginGestureDirection): boolean {
  return direction === "left" || direction === "right";
}

/** Component of a movement `(dx, dy)` along `direction`. */
export function directedDistance(
  direction: OriginGestureDirection,
  dx: number,
  dy: number,
): number {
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
}

/** Absolute movement perpendicular to `direction`. */
export function crossDistance(
  direction: OriginGestureDirection,
  dx: number,
  dy: number,
): number {
  return isHorizontal(direction) ? Math.abs(dy) : Math.abs(dx);
}

/**
 * CSS `touch-action` for a host recognizing the given directions: native
 * scrolling is preserved on any axis no gesture claims.
 */
export function touchActionFor(
  directions: Iterable<OriginGestureDirection>,
): "none" | "pan-x" | "pan-y" | "auto" {
  let horizontal = false;
  let vertical = false;
  for (const direction of directions) {
    if (isHorizontal(direction)) horizontal = true;
    else vertical = true;
  }
  if (horizontal && vertical) return "none";
  if (horizontal) return "pan-y";
  if (vertical) return "pan-x";
  return "auto";
}
