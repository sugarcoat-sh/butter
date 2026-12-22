import type { ShallowRef } from "vue";
import type { OriginChoreography } from "../choreography";
import { warn } from "../shared";
import type { MutableOriginOperation, OriginTransitionTiming } from "./types";

/*
 * Checks and timings of a scene created with `debug: true`. Other scenes never
 * construct this, so they pay for none of it.
 */

/** A host's rendered transform as a 4×4 matrix, plus its opacity. */
interface Pose {
  readonly matrix: readonly number[];
  readonly opacity: number;
}

/** Read a visible host's rendered pose; `null` if hidden or unreadable. */
const poseOf = (host: HTMLElement): Pose | null => {
  const style = getComputedStyle(host);
  if (style.visibility === "hidden") return null;
  const matrix = parseMatrix(style.transform);
  const opacity = Number(style.opacity);
  return matrix && Number.isFinite(opacity) ? { matrix, opacity } : null;
};

/** Parse a computed `transform` ("none", matrix() or matrix3d()). */
const parseMatrix = (transform: string): number[] | null => {
  if (!transform || transform === "none")
    return [1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1];
  const values = /^matrix(3d)?\(([^)]*)\)$/.exec(transform);
  if (!values) return null;
  const numbers = values[2]!.split(",").map(Number);
  if (numbers.some((value) => !Number.isFinite(value))) return null;
  if (values[1]) return numbers.length === 16 ? numbers : null;
  if (numbers.length !== 6) return null;
  const [a, b, c, d, e, f] = numbers as [
    number,
    number,
    number,
    number,
    number,
    number,
  ];
  return [a, b, 0, 0, c, d, 0, 0, 0, 0, 1, 0, e, f, 0, 1];
};

/** Equal within half a pixel of translation and 1% of anything else. */
const posesMatch = (a: Pose, b: Pose): boolean =>
  Math.abs(a.opacity - b.opacity) <= 0.01 &&
  a.matrix.every((value, index) => {
    const tolerance = index === 12 || index === 13 || index === 14 ? 0.5 : 0.01;
    return Math.abs(value - b.matrix[index]!) <= tolerance;
  });

type Timing = Omit<
  OriginTransitionTiming,
  "operationId" | "committed" | "durationMs"
> & { readonly start: number };

export class SceneDiagnostics {
  /** Choreographies already reported, so each warns once. */
  private readonly warned = new WeakSet<OriginChoreography>();
  private readonly timings = new WeakMap<
    MutableOriginOperation,
    { -readonly [Key in keyof Timing]: Timing[Key] }
  >();

  constructor(
    private readonly hosts: ReadonlyMap<string, HTMLElement>,
    private readonly lastTransition: ShallowRef<OriginTransitionTiming | null>,
  ) {}

  /**
   * Observe one `begin()`. Call the returned function once the operation's
   * target has mounted.
   *
   * @param atRest - Whether nothing is moving: only then do the pages have a
   * pose the new operation must continue from.
   */
  begin(
    choreography: OriginChoreography,
    atRest: boolean,
  ): (operation: MutableOriginOperation) => void {
    const start = performance.now();
    const poses =
      atRest && !this.warned.has(choreography) ? this.capturePoses() : null;
    return (operation) => {
      if (poses) this.warnOnJump(poses, choreography);
      this.timings.set(operation, {
        start,
        preparationMs: performance.now() - start,
        springFrames: 0,
        maxFrameMs: 0,
      });
    };
  }

  /** Count one spring frame of a settling operation. */
  springFrame(operation: MutableOriginOperation, intervalMs: number): void {
    const timing = this.timings.get(operation);
    if (!timing) return;
    timing.springFrames += 1;
    timing.maxFrameMs = Math.max(timing.maxFrameMs, intervalMs);
  }

  /** Publish the timing of an operation whose outcome is final. */
  conclude(operation: MutableOriginOperation, committed: boolean): void {
    const timing = this.timings.get(operation);
    if (!timing) return;
    const { start, ...metrics } = timing;
    this.lastTransition.value = {
      operationId: operation.id,
      committed,
      durationMs: performance.now() - start,
      ...metrics,
    };
  }

  /** Each visible host's rendered transform and opacity. */
  private capturePoses(): Map<string, Pose> {
    const poses = new Map<string, Pose>();
    for (const [key, host] of this.hosts) {
      const pose = poseOf(host);
      if (pose) poses.set(key, pose);
    }
    return poses;
  }

  /**
   * Warn when an operation's first frame moved a node that was visibly at
   * rest, the one-frame "pop" of mismatched choreographies.
   */
  private warnOnJump(
    before: Map<string, Pose>,
    choreography: OriginChoreography,
  ): void {
    if (this.warned.has(choreography)) return;
    for (const [key, pose] of before) {
      const host = this.hosts.get(key);
      const after = host && poseOf(host);
      if (!after || posesMatch(pose, after)) continue;
      this.warned.add(choreography);
      warn(
        `"${choreography.name ?? "anonymous"}" moved node "${key}" on its ` +
          "first frame. At progress 0 its effects should match the pose the " +
          "scene was resting in, usually the previous choreography at " +
          "progress 1; otherwise the view jumps.",
      );
      return;
    }
  }
}
