import ts from "typescript";
import { describe, expect, it } from "vitest";
import * as butter from "@sugarcoat.sh/butter";
import type {
  OriginChoreography,
  OriginGestureDefinition,
} from "@sugarcoat.sh/butter";
import { generateCode } from "./codegen";
import { presets } from "./config";
import { backDirection, forwardDirection } from "./directions";
import { effectAt, transitionMotion } from "./motion";

interface GeneratedModule {
  transition: OriginChoreography;
  transitionBack: OriginChoreography;
  swipeForward?: (next: () => unknown) => OriginGestureDefinition;
  swipeBack?: OriginGestureDefinition;
}

/** Compile the generated module and return its exports. */
function compile(source: string): GeneratedModule {
  const body = source.replace(
    /^import[\s\S]*?from "@sugarcoat\.sh\/butter";/,
    "",
  );
  const js = ts.transpileModule(body, {
    compilerOptions: {
      module: ts.ModuleKind.CommonJS,
      target: ts.ScriptTarget.ES2022,
    },
  }).outputText;
  const exports: Record<string, unknown> = {};
  new Function("exports", ...Object.keys(butter), js)(
    exports,
    ...Object.values(butter),
  );
  return exports as unknown as GeneratedModule;
}

const context = (progress: number) => ({
  progress,
  overshoot: 0,
  velocity: 0,
  phase: "interactive" as const,
  intent: "undecided" as const,
  viewport: { top: 0, left: 0, width: 375, height: 760 },
});

/** Compare CSS strings numerically so `0.30000000000000004` equals `0.3`. */
function normalize(value: unknown): unknown {
  return JSON.parse(
    JSON.stringify(value ?? {}, (_, entry) =>
      typeof entry === "number"
        ? Number(entry.toFixed(4))
        : typeof entry === "string"
          ? entry.replace(/-?\d*\.?\d+(e-?\d+)?/g, (n) =>
              String(Number(Number(n).toFixed(4))),
            )
          : entry,
    ),
  );
}

describe("generateCode", () => {
  for (const preset of presets) {
    it(`reproduces the live "${preset.label}" transition`, () => {
      const generated = compile(generateCode(preset.config));
      const motion = transitionMotion(preset.config);
      for (const progress of [0, 0.3, 0.75, 1]) {
        const effects = generated.transition.effects(context(progress));
        expect(normalize(effects.source)).toEqual(
          normalize(effectAt(motion.source, progress)),
        );
        expect(normalize(effects.target)).toEqual(
          normalize(effectAt(motion.target, progress)),
        );
      }
    });
  }

  it("generates gestures in the configured directions", () => {
    const config = presets[0]!.config;
    const { swipeForward, swipeBack } = compile(generateCode(config));
    expect(swipeForward!(() => null).direction).toBe(
      forwardDirection(config.enterFrom),
    );
    expect(swipeBack!.direction).toBe(backDirection(config.enterFrom));
  });

  it("carries the release options, omitting library defaults", () => {
    const config = structuredClone(presets[0]!.config);
    const defaults = compile(generateCode(config)).transition;
    expect(defaults.commitThreshold).toBeUndefined();
    expect(defaults.commitVelocity).toBeUndefined();

    config.release = { progress: 40, velocity: 120 };
    const tuned = compile(generateCode(config)).transition;
    expect(tuned.commitThreshold).toBe(0.4);
    expect(tuned.commitVelocity).toBe(1.2);
    // Back retraces forward, so it shares the release options.
    expect(compile(generateCode(config)).transitionBack.commitVelocity).toBe(
      1.2,
    );
  });
});
