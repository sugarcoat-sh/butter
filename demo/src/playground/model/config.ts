import {
  originDefaults,
  type OriginGestureProgressAnchor,
  type OriginPlacement,
} from "@sugarcoat.sh/butter";

export type Edge = "left" | "right" | "top" | "bottom";
export type GestureRegion = Edge | "anywhere";

/** Where a gesture may begin on its screen. */
export interface GestureConfig {
  enabled: boolean;
  from: GestureRegion;
  /** Width of the edge strip in CSS pixels when `from` is an edge. */
  edgeSize: number;
}

/**
 * Everything the playground lets you tune. The forward transition is derived
 * from these values; the back transition is its exact mirror image.
 */
export interface TransitionConfig {
  /** Side the incoming screen travels from, or `"none"` to transform in place. */
  enterFrom: Edge | "none";
  /** Whether the incoming screen is stacked above or beneath the current one. */
  placement: OriginPlacement;
  /** Incoming screen at the start of the transition (it always ends at rest). */
  target: {
    /** Fraction of its own size it starts away from rest. */
    distance: number;
    scale: number;
    opacity: number;
    /** Corner radius in pixels. */
    radius: number;
    /** Shadow strength from 0 to 1. */
    shadow: number;
  };
  /** Outgoing screen at the end of the transition (it always starts at rest). */
  source: {
    /** Fraction of its own size it travels in the same direction as the target. */
    offset: number;
    scale: number;
    opacity: number;
    radius: number;
  };
  gestures: {
    forward: GestureConfig;
    back: GestureConfig;
    /** Movement in pixels before a drag is recognized. */
    threshold: number;
    /** How much the gesture axis must dominate the cross axis. */
    axisDominance: number;
    progressFrom: OriginGestureProgressAnchor;
  };
  /**
   * How a release is decided: a flick at least `velocity` fast decides by its
   * direction (forward commits, backward cancels); otherwise it commits at
   * `progress` or beyond.
   */
  release: {
    /** Percent of the screen. */
    progress: number;
    /** Percent of the screen per second. */
    velocity: number;
  };
}

/** The library's release rule, in the percentages the controls use. */
export const releaseDefaults: TransitionConfig["release"] = {
  progress: originDefaults.commitThreshold * 100,
  velocity: originDefaults.commitVelocity * 100,
};

export interface Preset {
  id: string;
  label: string;
  description: string;
  config: TransitionConfig;
}

const gestureDefaults: TransitionConfig["gestures"] = {
  forward: { enabled: true, from: "anywhere", edgeSize: 32 },
  back: { enabled: true, from: "anywhere", edgeSize: 32 },
  threshold: originDefaults.threshold,
  axisDominance: originDefaults.axisDominance,
  progressFrom: originDefaults.progressFrom,
};

const restingTarget: TransitionConfig["target"] = {
  distance: 0,
  scale: 1,
  opacity: 1,
  radius: 0,
  shadow: 0,
};

const restingSource: TransitionConfig["source"] = {
  offset: 0,
  scale: 1,
  opacity: 1,
  radius: 0,
};

function preset(
  id: string,
  label: string,
  description: string,
  config: Partial<
    Omit<TransitionConfig, "target" | "source" | "gestures" | "release">
  > & {
    target?: Partial<TransitionConfig["target"]>;
    source?: Partial<TransitionConfig["source"]>;
    gestures?: Partial<
      Omit<TransitionConfig["gestures"], "forward" | "back">
    > & {
      forward?: Partial<GestureConfig>;
      back?: Partial<GestureConfig>;
    };
    release?: Partial<TransitionConfig["release"]>;
  },
): Preset {
  return {
    id,
    label,
    description,
    config: {
      enterFrom: config.enterFrom ?? "none",
      placement: config.placement ?? "above",
      target: { ...restingTarget, ...config.target },
      source: { ...restingSource, ...config.source },
      gestures: {
        ...gestureDefaults,
        ...config.gestures,
        forward: { ...gestureDefaults.forward, ...config.gestures?.forward },
        back: { ...gestureDefaults.back, ...config.gestures?.back },
      },
      release: { ...releaseDefaults, ...config.release },
    },
  };
}

export const presets: readonly Preset[] = [
  preset("push", "Push", "Native stack push with a parallax source.", {
    enterFrom: "right",
    target: { distance: 1, shadow: 0.3 },
    source: { offset: 0.3, opacity: 0.8 },
    gestures: { back: { from: "left", edgeSize: 40 } },
  }),
  preset(
    "sheet",
    "Sheet",
    "Card presented from the bottom over a receding page.",
    {
      enterFrom: "bottom",
      release: { progress: 30 },
      target: { distance: 1, radius: 20, shadow: 0.45 },
      source: { scale: 0.92, opacity: 0.6, radius: 20 },
    },
  ),
  preset("fade", "Fade", "Cross-fade in place.", {
    target: { opacity: 0 },
    source: { opacity: 0 },
  }),
  preset(
    "zoom",
    "Zoom",
    "Target grows in while the source pushes past the viewer.",
    {
      target: { scale: 0.86, opacity: 0 },
      source: { scale: 1.12, opacity: 0 },
    },
  ),
  preset(
    "reveal",
    "Reveal",
    "Source slides away to uncover a target beneath it.",
    {
      enterFrom: "right",
      placement: "under",
      target: { distance: 0.3, opacity: 0.6 },
      source: { offset: 1, radius: 24 },
    },
  ),
  preset("drop", "Drop", "Panel drops from the top edge.", {
    enterFrom: "top",
    target: { distance: 1, radius: 28, shadow: 0.5 },
    source: { offset: 0.08, scale: 0.96, opacity: 0.7 },
  }),
];

export function defaultConfig(): TransitionConfig {
  return structuredClone(presets[0]!.config);
}
