import type {
  OriginGestureDirection,
  OriginPlacement,
} from "@sugarcoat-sh/butter";
import type { TransitionConfig } from "./config";

const opposite = {
  above: "under",
  under: "above",
  left: "right",
  right: "left",
  up: "down",
  down: "up",
} as const;

/** Back stacks the screens the other way round from forward. */
export function backPlacement(placement: OriginPlacement): OriginPlacement {
  return opposite[placement];
}

/** Dragging back moves the finger towards the side the screen came from. */
export function backDirection(
  enterFrom: TransitionConfig["enterFrom"],
): OriginGestureDirection {
  switch (enterFrom) {
    case "left":
      return "left";
    case "top":
      return "up";
    case "bottom":
      return "down";
    default:
      return "right";
  }
}

export function forwardDirection(
  enterFrom: TransitionConfig["enterFrom"],
): OriginGestureDirection {
  return opposite[backDirection(enterFrom)];
}
