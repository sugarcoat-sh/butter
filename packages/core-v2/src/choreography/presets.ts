import { defineOriginChoreography } from "./define";

const percent = (value: number) => `${(value * 100).toFixed(4)}%`;

/**
 * Native-style forward motion: the target enters above the source while the
 * source recedes slightly. These presets are examples; applications can
 * replace them with arbitrary `defineOriginChoreography()` callbacks.
 */
export const slideLeft = defineOriginChoreography({
  name: "slide-left",
  commitThreshold: 0.36,
  commitVelocity: 0.6,
  effects: ({ progress }) => ({
    source: {
      transform: `translate3d(${percent(progress * -0.24)}, 0, 0) scale(${1 - progress * 0.025})`,
      opacity: 1 - progress * 0.16,
    },
    target: {
      transform: `translate3d(${percent(1 - progress)}, 0, 0)`,
    },
  }),
});

/**
 * Back motion reveals the target underneath the source. This is merely a
 * visual routine; the `back()` action selects retained-history behavior.
 */
export const slideRight = defineOriginChoreography({
  name: "slide-right",
  commitThreshold: 0.36,
  commitVelocity: 0.6,
  effects: ({ progress }) => ({
    source: {
      transform: `translate3d(${percent(progress)}, 0, 0)`,
    },
    target: {
      transform: `translate3d(${percent(-0.24 + progress * 0.24)}, 0, 0) scale(${0.975 + progress * 0.025})`,
      opacity: 0.84 + progress * 0.16,
    },
  }),
});

/**
 * Cross-fade preset that fades the source out while fading the target in.
 *
 * The default release thresholds from the scene are used.
 */
export const fade = defineOriginChoreography({
  name: "fade",
  effects: ({ progress }) => ({
    source: { opacity: 1 - progress },
    target: { opacity: progress },
  }),
});
