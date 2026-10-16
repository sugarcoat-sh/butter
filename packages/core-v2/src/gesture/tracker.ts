import { clamp01 } from "../shared/geometry";
import { crossDistance, directedDistance, isHorizontal } from "./direction";
import type { OriginGestureDirection } from "./types";

type PointerSample = Pick<PointerEvent, "clientX" | "clientY" | "timeStamp">;

/** Shortest frame interval assumed when computing velocity, in ms. */
const MIN_SAMPLE_INTERVAL = 8;
/**
 * A release without movement after this many ms is treated as a hold, so the
 * last move's flick velocity no longer applies.
 */
const HOLD_RELEASE_INTERVAL = 80;

/**
 * Measures one pointer sequence's movement along a gesture direction.
 *
 * Progress and velocity are normalized by the host's size along the gesture
 * axis, so `1` means one full host width (or height).
 */
export class DirectionalTracker {
  /** Directed distance from the start, in CSS pixels. */
  distance = 0;
  /** Absolute cross-axis distance from the start, in CSS pixels. */
  crossDistance = 0;
  /** Directed distance as a fraction of host size, clamped to `0..1`. */
  progress = 0;
  /** Latest directed velocity in progress units per second. */
  velocity = 0;

  private readonly horizontal: boolean;
  /** Whether progress grows as the axis coordinate decreases. */
  private readonly reversed: boolean;
  private lastCoordinate: number;
  private lastTime: number;

  constructor(
    private readonly direction: OriginGestureDirection,
    private readonly start: PointerSample,
    /** Host size along the gesture axis, read at every sample. */
    private readonly axisSize: () => number,
  ) {
    this.horizontal = isHorizontal(direction);
    this.reversed = direction === "left" || direction === "up";
    this.lastCoordinate = this.coordinateOf(start);
    this.lastTime = start.timeStamp;
  }

  private coordinateOf(event: PointerSample) {
    return this.horizontal ? event.clientX : event.clientY;
  }

  /** Movement from the start without recording a sample. */
  displacement(event: PointerSample) {
    const dx = event.clientX - this.start.clientX;
    const dy = event.clientY - this.start.clientY;
    return {
      distance: directedDistance(this.direction, dx, dy),
      crossDistance: crossDistance(this.direction, dx, dy),
    };
  }

  /** Record a sample, updating distance, progress, and velocity. */
  sample(event: PointerSample, release = false): void {
    const { distance, crossDistance } = this.displacement(event);
    this.distance = distance;
    this.crossDistance = crossDistance;

    const size = Math.max(1, this.axisSize());
    const coordinate = this.coordinateOf(event);
    const step = this.reversed
      ? this.lastCoordinate - coordinate
      : coordinate - this.lastCoordinate;
    const interval = event.timeStamp - this.lastTime;
    this.progress = clamp01(distance / size);
    // Pointer-up commonly repeats the final pointer-move coordinate. Preserve
    // that move's flick velocity for a prompt release, but decay it when the
    // pointer was held still long enough for the flick to have ended.
    if (!release || step !== 0 || interval > HOLD_RELEASE_INTERVAL)
      this.velocity =
        (step * 1000) / (Math.max(MIN_SAMPLE_INTERVAL, interval) * size);

    this.lastCoordinate = coordinate;
    this.lastTime = event.timeStamp;
  }
}
