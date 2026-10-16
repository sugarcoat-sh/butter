import { clamp, clamp01 } from "../shared/geometry";

/*
 * A damped spring settles an operation toward 0 or 1. It keeps release
 * velocity continuous with pointer motion without imposing a fixed-duration
 * easing on custom choreographies.
 */

const STIFFNESS = 280;
const DAMPING = 30;
/** Fixed integration step, in seconds. */
const STEP = 1 / 120;
/** Frame durations are clamped to this range, in seconds. */
const MIN_FRAME = 0.001;
const MAX_FRAME = 0.032;
/** Release velocities beyond this magnitude are clamped. */
const MAX_INITIAL_VELOCITY = 8;
const POSITION_TOLERANCE = 0.002;
const VELOCITY_TOLERANCE = 0.02;

/** Position and velocity of a spring, in progress units. */
export interface SpringState {
  readonly position: number;
  readonly velocity: number;
}

/**
 * Advance a spring by one animation frame.
 *
 * @param elapsedMs - Time since the previous frame in milliseconds.
 */
export function stepSpring(
  state: SpringState,
  target: number,
  elapsedMs: number,
): SpringState & { readonly done: boolean } {
  const elapsed = clamp(elapsedMs / 1000, MIN_FRAME, MAX_FRAME);
  const iterations = Math.max(1, Math.ceil(elapsed / STEP));
  const dt = elapsed / iterations;
  let { position, velocity } = state;
  for (let index = 0; index < iterations; index += 1) {
    const acceleration = (target - position) * STIFFNESS - velocity * DAMPING;
    velocity += acceleration * dt;
    position += velocity * dt;
  }
  const done =
    Math.abs(target - position) < POSITION_TOLERANCE &&
    Math.abs(velocity) < VELOCITY_TOLERANCE;
  return { position, velocity, done };
}

/** Receives each frame's progress; returns `false` to stop the spring. */
export type SpringFrame = (progress: number, velocity: number) => boolean;

/**
 * Run a spring on `requestAnimationFrame` until it rests at `target` or
 * `onFrame` reports that its subject no longer exists.
 *
 * Every reported progress is clamped to `0..1`; the final frame reports
 * exactly `target` with zero velocity.
 */
export function runSpring(
  from: SpringState,
  target: number,
  onFrame: SpringFrame,
): Promise<void> {
  return new Promise<void>((resolve) => {
    let state: SpringState = {
      position: from.position,
      velocity: clamp(
        from.velocity,
        -MAX_INITIAL_VELOCITY,
        MAX_INITIAL_VELOCITY,
      ),
    };
    let previous = performance.now();

    const frame = (time: number) => {
      const next = stepSpring(state, target, time - previous);
      previous = time;
      state = next;
      const alive = next.done
        ? onFrame(target, 0)
        : onFrame(clamp01(next.position), next.velocity);
      if (!alive || next.done) resolve();
      else window.requestAnimationFrame(frame);
    };
    window.requestAnimationFrame(frame);
  });
}
