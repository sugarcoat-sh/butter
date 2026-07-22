import { nextTick, type ShallowRef } from "vue";
import type { NativeTransaction } from "../types";
import { monotonicNow } from "./route-entry";

export function shouldCommitGesture(
  progress: number,
  velocity: number,
  threshold = 0.36,
) {
  return progress >= threshold || (progress >= 0.08 && velocity >= 1.1);
}

/** Convert release velocity into a bounded spring simulation rate. */
export function springTimeScaleForVelocity(velocity: number) {
  return 1 + Math.min(2, Math.abs(velocity) * 0.3);
}

export async function prepareMountedView() {
  await nextTick();
  if (typeof window === "undefined") return;
  if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
  await new Promise<void>((resolve) =>
    window.requestAnimationFrame(() => resolve()),
  );
}

export function animateProgress(
  transactionState: ShallowRef<NativeTransaction | null>,
  target: number,
  initialVelocity: number,
) {
  const transaction = transactionState.value;
  if (!transaction) return Promise.resolve();
  if (
    typeof window === "undefined" ||
    window.matchMedia("(prefers-reduced-motion: reduce)").matches
  ) {
    transactionState.value = {
      ...transaction,
      progress: target,
      velocity: 0,
      phase: "settling",
    };
    return Promise.resolve();
  }

  return new Promise<void>((resolve) => {
    let position = transaction.progress;
    let velocity = Math.max(-12, Math.min(12, initialVelocity));
    const timeScale = springTimeScaleForVelocity(initialVelocity);
    let previous = monotonicNow();
    const step = (time: number) => {
      const live = transactionState.value;
      if (!live || live.id !== transaction.id) return resolve();
      const elapsed =
        Math.min(0.032, Math.max(0.001, (time - previous) / 1000)) * timeScale;
      previous = time;
      const iterations = Math.max(1, Math.ceil(elapsed / (1 / 120)));
      const dt = elapsed / iterations;
      for (let iteration = 0; iteration < iterations; iteration += 1) {
        const displacement = target - position;
        const acceleration = displacement * 280 - velocity * 30;
        velocity += acceleration * dt;
        position += velocity * dt;
      }
      const done =
        Math.abs(target - position) < 0.002 && Math.abs(velocity) < 0.02;
      transactionState.value = {
        ...live,
        progress: done ? target : Math.max(0, Math.min(1, position)),
        velocity,
        phase: "settling",
      };
      if (done) resolve();
      else requestAnimationFrame(step);
    };
    requestAnimationFrame(step);
  });
}
