import { isHorizontal } from "./geometry";
import type { OriginGestureDefinition, OriginGestureDirection } from "./types";

/*
 * Sharing touches with the browser: which native pans a gesture host keeps.
 */

/** Whether a gesture shares its axis with native scrolling. */
export const sharesScroll = (definition: OriginGestureDefinition): boolean =>
  definition.start.kind === "scroll-edge";

/**
 * Whether the browser supports direction-specific `touch-action` values
 * (`pan-up`, `pan-down`, …). Chromium does; where it is missing (Safari),
 * scroll-edge gestures fall back to claiming touches from JavaScript.
 */
export const supportsDirectionalPan = (): boolean =>
  typeof CSS !== "undefined" &&
  typeof CSS.supports === "function" &&
  CSS.supports("touch-action", "pan-down");

type PanDirection = "left" | "right" | "up" | "down";

/**
 * The pan a finger moving `direction` would start. A finger moving down pans
 * the content up (toward its top), which is what pull-to-refresh reserves.
 */
const PAN_OF: Record<OriginGestureDirection, PanDirection> = {
  down: "up",
  up: "down",
  left: "right",
  right: "left",
};

/**
 * CSS `touch-action` for a gesture host. The browser keeps every pan that no
 * gesture needs, so native scrolling never waits for JavaScript:
 *
 * - a gesture that owns its axis removes that axis (`pan-y` remains for a
 *   horizontal gesture);
 * - a gesture sharing its axis with a scroller (`.from.scrollEdge()`) removes
 *   only the one pan its finger direction would start, and only where it
 *   admits a touch: in the scroller at its edge, or outside the scroller
 *   (`pan-x pan-down` for drag-down at the top). This is the pull-to-refresh
 *   pattern from the Pointer Events specification.
 *
 * @param admits - Whether a scroll-edge definition would admit a touch.
 * @param directional - Whether directional pan values are supported; without
 * them, shared axes stay fully pannable and `onTouchmove` claims touches.
 */
export const touchActionFor = (
  definitions: Iterable<Pick<OriginGestureDefinition, "direction" | "start">>,
  admits: (
    definition: Pick<OriginGestureDefinition, "start">,
  ) => boolean = () => false,
  directional = supportsDirectionalPan(),
): string => {
  const pans = new Set<PanDirection>(["left", "right", "up", "down"]);
  let any = false;
  for (const definition of definitions) {
    any = true;
    if (definition.start.kind === "scroll-edge") {
      if (directional && admits(definition))
        pans.delete(PAN_OF[definition.direction]);
      continue;
    }
    const pair: PanDirection[] = isHorizontal(definition.direction)
      ? ["left", "right"]
      : ["up", "down"];
    for (const pan of pair) pans.delete(pan);
  }
  if (!any) return "auto";
  if (pans.size === 4) return "manipulation";
  if (pans.size === 0) return "none";
  const axis = (a: PanDirection, b: PanDirection, both: string) =>
    pans.has(a) && pans.has(b)
      ? [both]
      : pans.has(a)
        ? [`pan-${a}`]
        : pans.has(b)
          ? [`pan-${b}`]
          : [];
  return [
    ...axis("left", "right", "pan-x"),
    ...axis("up", "down", "pan-y"),
  ].join(" ");
};
