import type { OriginEffect } from "@sugarcoat-sh/butter";
import type { Edge, TransitionConfig } from "./config";

/** A value interpolated linearly from `from` (progress 0) to `to` (progress 1). */
export interface Track {
  from: number;
  to: number;
}

/** Every animatable property of one screen, as linear tracks. */
export interface ScreenMotion {
  /** Translation in percent of the screen's own size. */
  x: Track;
  y: Track;
  scale: Track;
  opacity: Track;
  /** Corner radius in pixels. */
  radius: Track;
  /** Shadow alpha from 0 to 1. */
  shadow: Track;
}

export interface TransitionMotion {
  source: ScreenMotion;
  target: ScreenMotion;
}

/** Unit vector pointing from the centre of the screen towards an edge. */
const edgeVector: Record<Edge | "none", readonly [number, number]> = {
  left: [-1, 0],
  right: [1, 0],
  top: [0, -1],
  bottom: [0, 1],
  none: [0, 0],
};

const still = (value: number): Track => ({ from: value, to: value });
const track = (from: number, to: number): Track => ({ from, to });
// Avoid printing `-0` in generated code.
const percent = (value: number) => value * 100 + 0;

/**
 * Describe the forward transition as linear tracks.
 *
 * The incoming target travels from `enterFrom` to rest. The outgoing source
 * travels the same direction by `source.offset`, which gives parallax.
 */
export function transitionMotion(config: TransitionConfig): TransitionMotion {
  const [dx, dy] = edgeVector[config.enterFrom];
  const { target, source } = config;
  return {
    target: {
      x: track(percent(dx * target.distance), 0),
      y: track(percent(dy * target.distance), 0),
      scale: track(target.scale, 1),
      opacity: track(target.opacity, 1),
      radius: track(target.radius, 0),
      shadow: track(0, target.shadow),
    },
    source: {
      x: track(0, percent(-dx * source.offset)),
      y: track(0, percent(-dy * source.offset)),
      scale: track(1, source.scale),
      opacity: track(1, source.opacity),
      radius: track(0, source.radius),
      shadow: still(0),
    },
  };
}

const at = ({ from, to }: Track, progress: number) =>
  from + (to - from) * progress;
const isStill = ({ from, to }: Track, value: number) =>
  from === value && to === value;

/**
 * Which CSS features a screen needs. Unused features are left out of both the
 * runtime effect and the generated code.
 */
export function features(motion: ScreenMotion) {
  return {
    translate: !isStill(motion.x, 0) || !isStill(motion.y, 0),
    scale: !isStill(motion.scale, 1),
    opacity: !isStill(motion.opacity, 1),
    radius: !isStill(motion.radius, 0),
    shadow: !isStill(motion.shadow, 0),
  };
}

export const shadowCss = (alpha: string) => `0 0 48px rgb(0 0 0 / ${alpha})`;

/** Evaluate one screen's tracks into a scene effect at the given progress. */
export function effectAt(motion: ScreenMotion, progress: number): OriginEffect {
  const use = features(motion);
  const transforms: string[] = [];
  if (use.translate)
    transforms.push(
      `translate3d(${at(motion.x, progress)}%, ${at(motion.y, progress)}%, 0)`,
    );
  if (use.scale) transforms.push(`scale(${at(motion.scale, progress)})`);

  const effect: OriginEffect = {};
  if (transforms.length) effect.transform = transforms.join(" ");
  if (use.opacity) effect.opacity = at(motion.opacity, progress);
  if (use.radius || use.shadow) {
    effect.style = {};
    if (use.radius)
      effect.style.borderRadius = `${at(motion.radius, progress)}px`;
    if (use.shadow)
      effect.style.boxShadow = shadowCss(String(at(motion.shadow, progress)));
  }
  return effect;
}
