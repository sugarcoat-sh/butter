import type { OriginChoreography } from "./choreography";

/*
 * The release rule: whether an operation that is let go commits. The scene
 * applies it, and gestures use its distance half to know when a drag is armed.
 */

/** Used when a choreography does not supply its own `commitThreshold`. */
export const DEFAULT_COMMIT_THRESHOLD = 0.25;

/** Used when a choreography does not supply its own `commitVelocity`. */
export const DEFAULT_COMMIT_VELOCITY = 0.2;

/**
 * How much of the way still to go an operation has covered: `0` where it
 * started, `1` at full progress. It is `progress` itself unless the operation
 * took over a moving page (see `startProgress`).
 */
export const coveredShare = (
  progress: number,
  startProgress: number,
): number =>
  progress >= 1 ? 1 : (progress - startProgress) / (1 - startProgress);

/** Whether covering `share` of the way still to go is far enough to commit. */
export const passesCommitThreshold = (
  { commitThreshold = DEFAULT_COMMIT_THRESHOLD }: OriginChoreography,
  share: number,
): boolean => share >= commitThreshold;

/**
 * Decide a release from velocity, then distance: a flick at least
 * `commitVelocity` fast decides by its direction, forward committing and
 * backward cancelling, regardless of distance. Slower releases commit once
 * they cover `commitThreshold` of the way still to go.
 */
export const shouldCommit = (operation: {
  readonly choreography: OriginChoreography;
  readonly startProgress: number;
  readonly progress: number;
  readonly velocity: number;
}): boolean => {
  const { choreography, startProgress, progress, velocity } = operation;
  const { commitVelocity = DEFAULT_COMMIT_VELOCITY } = choreography;
  if (velocity >= commitVelocity) return true;
  if (velocity <= -commitVelocity) return false;
  return passesCommitThreshold(
    choreography,
    coveredShare(progress, startProgress),
  );
};
