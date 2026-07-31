import { defineOriginChoreography } from "@native-vue-router/core-v2";

const percent = (value: number) => `${(value * 100).toFixed(3)}%`;

/** A bottom-up cover similar to presenting a native media player. */
export const coverUp = defineOriginChoreography({
  name: "cover-up",
  commitThreshold: 0.3,
  commitVelocity: 0.75,
  effects: ({ progress }) => ({
    source: {
      transform: `translate3d(0, ${percent(progress * -0.035)}, 0) scale(${1 - progress * 0.055})`,
      opacity: 1 - progress * 0.22,
      style: { filter: `saturate(${1 - progress * 0.3})` },
    },
    target: {
      transform: `translate3d(0, ${percent(1 - progress)}, 0)`,
      style: {
        borderRadius: `${(1 - progress) * 30}px`,
        boxShadow: `0 -24px 80px rgb(0 0 0 / ${progress * 0.38})`,
      },
    },
  }),
});

/** Reverse of coverUp. The retained origin instance is revealed underneath. */
export const coverDown = defineOriginChoreography({
  name: "cover-down",
  commitThreshold: 0.28,
  commitVelocity: 0.72,
  effects: ({ progress }) => ({
    source: {
      transform: `translate3d(0, ${percent(progress)}, 0)`,
      style: { borderRadius: `${progress * 30}px` },
    },
    target: {
      transform: `translate3d(0, ${percent(-0.035 + progress * 0.035)}, 0) scale(${0.945 + progress * 0.055})`,
      opacity: 0.78 + progress * 0.22,
      style: { filter: `saturate(${0.7 + progress * 0.3})` },
    },
  }),
});

/**
 * A scale-and-focus transition. Filters use local-last CSS composition while
 * geometry remains independently composable with any ancestor operation.
 */
export const focusPortal = defineOriginChoreography({
  name: "focus-portal",
  commitThreshold: 0.32,
  effects: ({ progress }) => ({
    source: {
      transform: `scale(${1 - progress * 0.12})`,
      opacity: 1 - progress * 0.55,
      style: { filter: `blur(${progress * 8}px)` },
    },
    target: {
      transform: `translate3d(0, ${percent((1 - progress) * 0.08)}, 0) scale(${0.72 + progress * 0.28})`,
      opacity: progress,
      style: {
        borderRadius: `${(1 - progress) * 42}px`,
        filter: `blur(${(1 - progress) * 3}px)`,
      },
    },
  }),
});

export const unfocusPortal = defineOriginChoreography({
  name: "unfocus-portal",
  commitThreshold: 0.3,
  effects: ({ progress }) => ({
    source: {
      transform: `translate3d(0, ${percent(progress * 0.08)}, 0) scale(${1 - progress * 0.28})`,
      opacity: 1 - progress,
      style: {
        borderRadius: `${progress * 42}px`,
        filter: `blur(${progress * 3}px)`,
      },
    },
    target: {
      transform: `scale(${0.88 + progress * 0.12})`,
      opacity: 0.45 + progress * 0.55,
      style: { filter: `blur(${(1 - progress) * 8}px)` },
    },
  }),
});

/** A deliberately expressive transition for the four-direction gesture lab. */
export const cardFlip = defineOriginChoreography({
  name: "card-flip",
  commitThreshold: 0.42,
  effects: ({ progress }) => ({
    source: {
      transform: `perspective(900px) rotateY(${-progress * 86}deg) scale(${1 - progress * 0.08})`,
      opacity: 1 - progress * 0.68,
      style: { transformOrigin: "left center" },
    },
    target: {
      transform: `perspective(900px) rotateY(${(1 - progress) * 86}deg) scale(${0.92 + progress * 0.08})`,
      opacity: 0.3 + progress * 0.7,
      style: { transformOrigin: "right center" },
    },
  }),
});

/**
 * The frame contribution affects both sides of the edge. If this operation is
 * chained, descendants inherit the same small vertical arc.
 */
export const arcSlide = defineOriginChoreography({
  name: "arc-slide",
  commitThreshold: 0.34,
  commitVelocity: 0.8,
  effects: ({ progress }) => ({
    frame: {
      transform: `translate3d(0, ${-Math.sin(progress * Math.PI) * 9}px, 0)`,
    },
    source: {
      transform: `translate3d(${percent(progress * -0.28)}, 0, 0) rotate(${-progress * 1.5}deg) scale(${1 - progress * 0.035})`,
      opacity: 1 - progress * 0.22,
    },
    target: {
      transform: `translate3d(${percent(1 - progress)}, 0, 0) rotate(${(1 - progress) * 2.5}deg)`,
    },
  }),
});

export const rise = defineOriginChoreography({
  name: "rise",
  commitThreshold: 0.33,
  effects: ({ progress }) => ({
    source: {
      transform: `translate3d(0, ${percent(progress * -0.18)}, 0) scale(${1 - progress * 0.04})`,
      opacity: 1 - progress * 0.3,
    },
    target: {
      transform: `translate3d(0, ${percent(1 - progress)}, 0)`,
    },
  }),
});

export const fall = defineOriginChoreography({
  name: "fall",
  commitThreshold: 0.33,
  effects: ({ progress }) => ({
    source: {
      transform: `translate3d(0, ${percent(progress)}, 0)`,
    },
    target: {
      transform: `translate3d(0, ${percent(-0.18 + progress * 0.18)}, 0) scale(${0.96 + progress * 0.04})`,
      opacity: 0.7 + progress * 0.3,
    },
  }),
});

/**
 * A connected presentation rather than a full-screen route replacement.
 *
 * At rest the page has moved right by two thirds, leaving its left third
 * visible in the exposed rail. `persistAtRest` keeps these progress-1 effects
 * connected after commit instead of parking and hiding the page.
 */
export const partialDrawerOpen = defineOriginChoreography({
  name: "partial-drawer-open",
  persistAtRest: true,
  commitThreshold: 0.28,
  commitVelocity: 0.68,
  effects: ({ progress }) => ({
    source: {
      transform: `translate3d(${percent(progress * (2 / 3))}, 0, 0)`,
      style: {
        filter: `brightness(${1 - progress * 0.22})`,
      },
    },
    target: {
      transform: `translate3d(${percent((progress - 1) * (2 / 3))}, 0, 0)`,
      opacity: 0.35 + progress * 0.65,
      style: {
        boxShadow: `24px 0 70px rgb(0 0 0 / ${progress * 0.36})`,
      },
    },
  }),
});

/** Reciprocal close motion for the connected two-thirds drawer. */
export const partialDrawerClose = defineOriginChoreography({
  name: "partial-drawer-close",
  commitThreshold: 0.28,
  commitVelocity: 0.68,
  effects: ({ progress }) => ({
    source: {
      transform: `translate3d(${percent(progress * (-2 / 3))}, 0, 0)`,
      opacity: 1 - progress * 0.65,
      style: {
        boxShadow: `24px 0 70px rgb(0 0 0 / ${(1 - progress) * 0.36})`,
      },
    },
    target: {
      transform: `translate3d(${percent((1 - progress) * (2 / 3))}, 0, 0)`,
      style: {
        filter: `brightness(${0.78 + progress * 0.22})`,
      },
    },
  }),
});

/**
 * Reveal a full-screen overlay from above while its actual dialog remains
 * anchored to the left. The gesture's custom start predicate lives in the
 * originating view; choreography remains concerned only with movement.
 */
export const dropEdgeDialog = defineOriginChoreography({
  name: "drop-edge-dialog",
  commitThreshold: 0.24,
  commitVelocity: 0.62,
  effects: ({ progress }) => ({
    source: {
      transform: `scale(${1 - progress * 0.025})`,
      opacity: 1 - progress * 0.38,
      style: {
        filter: `saturate(${1 - progress * 0.35})`,
      },
    },
    target: {
      transform: `translate3d(0, ${percent((1 - progress) * -0.018)}, 0)`,
      opacity: 1,
      style: {
        clipPath: `inset(0 0 ${percent(1 - progress)} 0)`,
        filter: `drop-shadow(0 28px 70px rgb(0 0 0 / ${progress * 0.55}))`,
      },
    },
  }),
});

/** Reverse the edge dialog upward and reveal its retained origin instance. */
export const liftEdgeDialog = defineOriginChoreography({
  name: "lift-edge-dialog",
  commitThreshold: 0.24,
  commitVelocity: 0.62,
  effects: ({ progress }) => ({
    source: {
      transform: `translate3d(0, ${percent(progress * -0.018)}, 0)`,
      opacity: 1,
      style: {
        clipPath: `inset(0 0 ${percent(progress)} 0)`,
      },
    },
    target: {
      transform: `scale(${0.975 + progress * 0.025})`,
      opacity: 0.62 + progress * 0.38,
      style: {
        filter: `saturate(${0.65 + progress * 0.35})`,
      },
    },
  }),
});

/**
 * Compact horizontal motion for a nested carousel. Its smaller source travel
 * keeps the retained slide visible behind the incoming card.
 */
export const nestedCarouselForward = defineOriginChoreography({
  name: "nested-carousel-forward",
  commitThreshold: 0.3,
  commitVelocity: 0.7,
  effects: ({ progress }) => ({
    source: {
      transform: `translate3d(${percent(progress * -0.18)}, 0, 0) scale(${1 - progress * 0.045})`,
      opacity: 1 - progress * 0.35,
      style: { filter: `saturate(${1 - progress * 0.25})` },
    },
    target: {
      transform: `translate3d(${percent(1 - progress)}, 0, 0)`,
      style: {
        borderRadius: `${(1 - progress) * 28}px`,
        boxShadow: `-24px 0 60px rgb(0 0 0 / ${progress * 0.3})`,
      },
    },
  }),
});

/** Reverse reveal for the cooperative nested carousel. */
export const nestedCarouselBack = defineOriginChoreography({
  name: "nested-carousel-back",
  commitThreshold: 0.3,
  commitVelocity: 0.7,
  effects: ({ progress }) => ({
    source: {
      transform: `translate3d(${percent(progress)}, 0, 0)`,
      style: { borderRadius: `${progress * 28}px` },
    },
    target: {
      transform: `translate3d(${percent(-0.18 + progress * 0.18)}, 0, 0) scale(${0.955 + progress * 0.045})`,
      opacity: 0.65 + progress * 0.35,
      style: { filter: `saturate(${0.75 + progress * 0.25})` },
    },
  }),
});

/**
 * Vertical nested-deck motion with a shared sideways arc. The frame effect
 * demonstrates that nested scenes retain the same composition semantics.
 */
export const nestedDeckForward = defineOriginChoreography({
  name: "nested-deck-forward",
  commitThreshold: 0.32,
  effects: ({ progress }) => ({
    frame: {
      transform: `translate3d(${Math.sin(progress * Math.PI) * 10}px, 0, 0)`,
    },
    source: {
      transform: `translate3d(0, ${percent(progress * -0.12)}, 0) rotate(${-progress * 2}deg) scale(${1 - progress * 0.06})`,
      opacity: 1 - progress * 0.4,
    },
    target: {
      transform: `translate3d(0, ${percent(1 - progress)}, 0) rotate(${(1 - progress) * 3}deg)`,
    },
  }),
});

/** Downward reverse of the nested vertical deck. */
export const nestedDeckBack = defineOriginChoreography({
  name: "nested-deck-back",
  commitThreshold: 0.32,
  effects: ({ progress }) => ({
    frame: {
      transform: `translate3d(${-Math.sin(progress * Math.PI) * 10}px, 0, 0)`,
    },
    source: {
      transform: `translate3d(0, ${percent(progress)}, 0) rotate(${progress * 3}deg)`,
    },
    target: {
      transform: `translate3d(0, ${percent(-0.12 + progress * 0.12)}, 0) rotate(${(1 - progress) * -2}deg) scale(${0.94 + progress * 0.06})`,
      opacity: 0.6 + progress * 0.4,
    },
  }),
});

/**
 * Intentionally dramatic cube turn used by the conflict case so it is obvious
 * when the child scene, rather than the page scene, owns the gesture.
 */
export const nestedCubeForward = defineOriginChoreography({
  name: "nested-cube-forward",
  commitThreshold: 0.38,
  effects: ({ progress }) => ({
    source: {
      transform: `perspective(720px) translate3d(${percent(progress * -0.5)}, 0, 0) rotateY(${progress * 72}deg)`,
      opacity: 1 - progress * 0.55,
      style: { transformOrigin: "right center" },
    },
    target: {
      transform: `perspective(720px) translate3d(${percent((1 - progress) * 0.5)}, 0, 0) rotateY(${(progress - 1) * 72}deg)`,
      opacity: 0.45 + progress * 0.55,
      style: { transformOrigin: "left center" },
    },
  }),
});

/** Reverse cube turn for retained slides in the conflict case. */
export const nestedCubeBack = defineOriginChoreography({
  name: "nested-cube-back",
  commitThreshold: 0.38,
  effects: ({ progress }) => ({
    source: {
      transform: `perspective(720px) translate3d(${percent(progress * 0.5)}, 0, 0) rotateY(${-progress * 72}deg)`,
      opacity: 1 - progress * 0.55,
      style: { transformOrigin: "left center" },
    },
    target: {
      transform: `perspective(720px) translate3d(${percent((progress - 1) * 0.5)}, 0, 0) rotateY(${(1 - progress) * 72}deg)`,
      opacity: 0.45 + progress * 0.55,
      style: { transformOrigin: "right center" },
    },
  }),
});
