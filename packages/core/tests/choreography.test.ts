import { reactive } from "vue";
import { describe, expect, it } from "vitest";
import {
  defineOriginChoreography,
  reverseChoreography,
  slideLeft,
  slideRight,
  type OriginChoreographyContext,
} from "../src";

function context(progress: number, overshoot = 0): OriginChoreographyContext {
  return {
    progress,
    overshoot,
    velocity: 0,
    phase: "interactive",
    intent: "undecided",
    viewport: { top: 0, left: 0, width: 400, height: 800 },
  };
}

/** Round every number, including those inside CSS strings, to 6 places. */
function rounded(value: unknown): unknown {
  return JSON.parse(
    JSON.stringify(value, (_, entry) =>
      typeof entry === "number"
        ? Number(entry.toFixed(6))
        : typeof entry === "string"
          ? entry.replace(/-?\d+\.\d+/g, (n) =>
              String(Number(Number(n).toFixed(6))),
            )
          : entry,
    ),
  );
}

describe("reverseChoreography", () => {
  it("mirrors progress and swaps source with target", () => {
    const reversed = reverseChoreography(slideLeft);
    for (const progress of [0, 0.25, 0.5, 1]) {
      expect(rounded(reversed.effects(context(progress)))).toEqual(
        rounded(slideRight.effects(context(progress))),
      );
    }
    expect(reversed.name).toBe("slide-left-reverse");
    expect(reversed.measure).toBe(false);
  });

  it("mirrors overshoot and the measured rects", () => {
    let seen: OriginChoreographyContext | undefined;
    const forward = defineOriginChoreography({
      effects: (received) => {
        seen = received;
        return {};
      },
    });
    const originRect = { top: 0, left: 0, width: 10, height: 10 };
    reverseChoreography(forward).effects({
      ...context(0.25, 0.1),
      velocity: 2,
      originRect,
    });
    expect(seen).toMatchObject({
      progress: 0.75,
      overshoot: -0.1,
      velocity: -2,
      targetRect: originRect,
      originRect: undefined,
    });
  });

  it("reads release options from a reactive original on every access", () => {
    const config = reactive({ threshold: 0.4, velocity: 0.5 });
    const forward = defineOriginChoreography({
      get commitThreshold() {
        return config.threshold;
      },
      get commitVelocity() {
        return config.velocity;
      },
      effects: () => ({}),
    });
    const reversed = reverseChoreography(forward);
    config.threshold = 0.7;
    config.velocity = 1.2;
    expect(reversed.commitThreshold).toBe(0.7);
    expect(reversed.commitVelocity).toBe(1.2);
  });
});
