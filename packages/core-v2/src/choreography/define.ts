import type { OriginChoreography } from "./types";

/**
 * Preserve type inference while declaring a custom choreography.
 *
 * The helper performs no runtime transformation. It gives custom routines a
 * named, documented construction point and validates their shape in TypeScript.
 *
 * @param choreography - Side-effect-free visual effect calculator and optional
 * release thresholds.
 * @returns The same choreography object.
 */
export function defineOriginChoreography(
  choreography: OriginChoreography,
): OriginChoreography {
  return choreography;
}

/** Distinguish a choreography from a plain options object. */
export function isChoreography(value: unknown): value is OriginChoreography {
  return (
    typeof value === "object" &&
    value !== null &&
    "effects" in value &&
    typeof value.effects === "function"
  );
}
