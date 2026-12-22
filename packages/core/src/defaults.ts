/**
 * What the library uses where a gesture or a choreography sets no value of its
 * own. Each key is named after the option it stands in for.
 *
 * Read it to show or compare against the defaults, as a settings panel does.
 * To change one, set the option.
 */
export const originDefaults = /* @__PURE__ */ Object.freeze({
  /** Directed movement in CSS pixels before a gesture captures. */
  threshold: 8,
  /** Ratio by which directed movement must exceed cross-axis movement. */
  axisDominance: 1.15,
  /** Where a gesture measures its progress from. */
  progressFrom: "recognition",
  /** Share of the way still to go that a release must have covered. */
  commitThreshold: 0.25,
  /** Speed, in progress units per second, at which a release is a flick. */
  commitVelocity: 0.2,
  /** Settling spring's pull toward rest. */
  stiffness: 280,
  /** Settling spring's resistance to motion. */
  damping: 30,
} as const);
