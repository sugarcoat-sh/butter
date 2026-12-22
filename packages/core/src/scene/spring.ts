import type { OriginSpring } from "../choreography";
import { clamp } from "../shared";

/*
 * The settling spring. A damped spring settles an operation toward 0 or 1. It keeps release
 * velocity continuous with pointer motion without imposing a fixed-duration
 * easing on custom choreographies.
 */

const DEFAULT_STIFFNESS = 280;
const DEFAULT_DAMPING = 30;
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
export const stepSpring = (
  state: SpringState,
  target: number,
  elapsedMs: number,
  spring: OriginSpring = {},
): SpringState & { readonly done: boolean } => {
  const stiffness = spring.stiffness ?? DEFAULT_STIFFNESS;
  const damping = spring.damping ?? DEFAULT_DAMPING;
  const elapsed = clamp(elapsedMs / 1000, MIN_FRAME, MAX_FRAME);
  const iterations = Math.max(1, Math.ceil(elapsed / STEP));
  const dt = elapsed / iterations;
  let { position, velocity } = state;
  for (let index = 0; index < iterations; index += 1) {
    const acceleration = (target - position) * stiffness - velocity * damping;
    velocity += acceleration * dt;
    position += velocity * dt;
  }
  const done =
    Math.abs(target - position) < POSITION_TOLERANCE &&
    Math.abs(velocity) < VELOCITY_TOLERANCE;
  return { position, velocity, done };
};

/**
 * Run a spring on `requestAnimationFrame` until it rests at `target` or
 * `onFrame` returns `false` because its subject no longer exists.
 *
 * Each frame reports the raw position; the final frame reports exactly
 * `target` with zero velocity.
 */
export const runSpring = (
  from: SpringState,
  target: number,
  onFrame: (position: number, velocity: number, intervalMs: number) => boolean,
  spring: OriginSpring = {},
): Promise<void> =>
  new Promise<void>((resolve) => {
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
      const intervalMs = time - previous;
      const next = stepSpring(state, target, intervalMs, spring);
      previous = time;
      state = next;
      const alive = next.done
        ? onFrame(target, 0, intervalMs)
        : onFrame(next.position, next.velocity, intervalMs);
      if (!alive || next.done) resolve();
      else window.requestAnimationFrame(frame);
    };
    window.requestAnimationFrame(frame);
  });
