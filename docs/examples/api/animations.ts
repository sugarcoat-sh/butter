import { defineOriginChoreography } from "@sugarcoat.sh/butter";

// #region define
const zoomIn = defineOriginChoreography({
  commitThreshold: 0.4,
  spring: { stiffness: 320, damping: 34 },
  effects: ({ progress }) => ({
    source: { opacity: 1 - progress * 0.5 },
    target: {
      transform: `scale(${0.8 + progress * 0.2})`,
      opacity: progress,
    },
  }),
});
// #endregion define

export { zoomIn };
