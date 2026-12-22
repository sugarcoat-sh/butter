import {
  back,
  forward,
  slideLeft,
  slideRight,
  type OriginAction,
} from "@sugarcoat.sh/butter";
import { prefersReducedMotion, sleep } from "../../lib/inView";
import type { Ghost, GhostDrag } from "../kit/ghost";
import { detailView } from "../kit/views";

interface Step extends GhostDrag {
  action: () => OriginAction;
  /** Milliseconds to linger once it has settled. */
  rest: number;
}

const script: readonly Step[] = [
  // Peek at the featured item, change our mind, let it spring home.
  {
    action: () => forward(detailView(0), slideLeft),
    from: { x: 0.86, y: 0.6 },
    direction: -1,
    keyframes: [
      { at: 0, progress: 0 },
      { at: 520, progress: 0.34 },
      { at: 820, progress: 0.3 },
      { at: 1250, progress: 0.06 },
      { at: 1400, progress: 0.04 },
    ],
    rest: 900,
  },
  // Commit with a flick.
  {
    action: () => forward(detailView(0), slideLeft),
    from: { x: 0.88, y: 0.58 },
    direction: -1,
    keyframes: [
      { at: 0, progress: 0 },
      { at: 380, progress: 0.18 },
      { at: 620, progress: 0.46 },
    ],
    rest: 2000,
  },
  // Swipe back from the left: the home screen was never unmounted.
  {
    action: () => back(slideRight),
    from: { x: 0.1, y: 0.5 },
    direction: 1,
    keyframes: [
      { at: 0, progress: 0 },
      { at: 500, progress: 0.4 },
      { at: 760, progress: 0.58 },
    ],
    rest: 2400,
  },
];

/** Loops the hero's script until the ghost is stopped. */
export async function playHero(
  ghost: Ghost,
  /** Resolves once the phone is on screen and the tab is visible. */
  whenVisible: () => Promise<void>,
) {
  if (prefersReducedMotion()) return;
  await sleep(1400);
  for (let index = 0; ; index = (index + 1) % script.length) {
    const { action, rest, ...path } = script[index]!;
    await whenVisible();
    if (!(await ghost.drag(action(), path))) return;
    await sleep(rest);
  }
}
