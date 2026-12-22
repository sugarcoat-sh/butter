import { crossDistance, directedDistance } from "./geometry";
import type { OriginGestureDirection } from "./types";

type PointerSample = Pick<PointerEvent, "clientX" | "clientY" | "timeStamp">;

/** Velocity is the trend of the samples in this many recent milliseconds. */
const VELOCITY_WINDOW = 100;
/** Shortest span, in ms, velocity is measured over, so bursts stay finite. */
const MIN_VELOCITY_SPAN = 8;

/**
 * Measures one pointer sequence's movement along a gesture direction.
 *
 * Progress and velocity are normalized by the gesture distance (by default
 * the host's size along the gesture axis), so `1` means one full distance.
 */
export class DirectionalTracker {
  /** Directed distance from the progress anchor, in CSS pixels. */
  distance = 0;
  /** Absolute cross-axis distance from the start, in CSS pixels. */
  crossDistance = 0;
  /** Directed distance ÷ gesture distance, unclamped so it can overshoot. */
  rawProgress = 0;
  /**
   * Directed velocity in progress units per second: the least-squares trend
   * of the last {@link VELOCITY_WINDOW} ms, so uneven sample timing and a
   * final held-still moment do not distort a flick.
   */
  velocity = 0;

  private readonly size: number;
  private readonly samples: { time: number; position: number }[];
  /** Directed distance from the start at which progress counts from zero. */
  private anchor = 0;

  constructor(
    private readonly direction: OriginGestureDirection,
    private readonly start: PointerSample,
    /** Movement that counts as full progress, in CSS pixels. */
    distance: number,
  ) {
    this.size = Math.max(1, distance);
    this.samples = [{ time: start.timeStamp, position: 0 }];
  }

  /** Movement from the start without recording a sample. */
  displacement(event: Pick<PointerSample, "clientX" | "clientY">) {
    const dx = event.clientX - this.start.clientX;
    const dy = event.clientY - this.start.clientY;
    return {
      distance: directedDistance(this.direction, dx, dy),
      crossDistance: crossDistance(this.direction, dx, dy),
    };
  }

  /**
   * Measure distance and progress from `event`'s position from now on, so
   * they start at zero there. Velocity is unaffected.
   */
  anchorAt(event: Pick<PointerSample, "clientX" | "clientY">): void {
    this.anchor = this.displacement(event).distance;
  }

  /** Record a sample, updating distance, progress, and velocity. */
  sample(event: PointerSample): void {
    const { distance, crossDistance } = this.displacement(event);
    this.distance = distance - this.anchor;
    this.crossDistance = crossDistance;
    this.rawProgress = this.distance / this.size;

    const samples = this.samples;
    samples.push({ time: event.timeStamp, position: distance });
    // Keep the window, but always at least two samples to measure between.
    const since = event.timeStamp - VELOCITY_WINDOW;
    while (samples.length > 2 && samples[1]!.time <= since) samples.shift();
    // Browsers send nothing while a finger is still, so one that paused was
    // resting there until now. Its old time would flatten the flick after it.
    samples[0]!.time = Math.max(samples[0]!.time, since);
    this.velocity = (DirectionalTracker.trend(samples) * 1000) / this.size;
  }

  /** Least-squares slope of position over time, in pixels per ms. */
  private static trend(samples: readonly { time: number; position: number }[]) {
    const first = samples[0]!;
    const last = samples[samples.length - 1]!;
    if (last.time - first.time < MIN_VELOCITY_SPAN)
      return (last.position - first.position) / MIN_VELOCITY_SPAN;
    const meanTime =
      samples.reduce((sum, { time }) => sum + time, 0) / samples.length;
    const meanPosition =
      samples.reduce((sum, { position }) => sum + position, 0) / samples.length;
    let covariance = 0;
    let variance = 0;
    for (const { time, position } of samples) {
      covariance += (time - meanTime) * (position - meanPosition);
      variance += (time - meanTime) ** 2;
    }
    return covariance / variance;
  }
}
