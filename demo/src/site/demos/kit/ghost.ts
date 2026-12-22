import type {
  OriginAction,
  OriginFinishOptions,
  OriginOperationHandle,
  OriginScene,
} from "@sugarcoat.sh/butter";
import { reactive } from "vue";
import { sleep } from "../../lib/inView";

/** Where the ghost finger is, in pixels inside the phone screen. */
export interface Finger {
  x: number;
  y: number;
  visible: boolean;
  pressed: boolean;
}

export interface GhostDrag {
  /** Where the finger lands, as fractions of the screen. */
  from: { x: number; y: number };
  /** Which way it travels: 1 is right, -1 is left. */
  direction: 1 | -1;
  /** Progress over time, in milliseconds from the start of the drag. */
  keyframes: readonly { at: number; progress: number }[];
}

export type Ghost = ReturnType<typeof createGhost>;

const easeInOut = (t: number) =>
  t < 0.5 ? 4 * t * t * t : 1 - (-2 * t + 2) ** 3 / 2;

/** Eased progress `elapsed` milliseconds into a drag. */
function progressAt(keyframes: GhostDrag["keyframes"], elapsed: number) {
  const index = keyframes.findIndex((frame) => frame.at >= elapsed);
  if (index === -1) return keyframes.at(-1)!.progress;
  const to = keyframes[index]!;
  const from = keyframes[Math.max(0, index - 1)]!;
  const t = Math.max(0, (elapsed - from.at) / (to.at - from.at || 1));
  return from.progress + (to.progress - from.progress) * easeInOut(t);
}

/**
 * A finger that drags a scene through the same public operation API a gesture
 * uses (`begin`, `update`, `finish`), so the phone shows real interactive
 * transitions, springs and all, until a person takes over.
 */
export function createGhost(options: {
  scene: OriginScene;
  screen: () => HTMLElement | null;
}) {
  const finger = reactive<Finger>({
    x: 0,
    y: 0,
    visible: false,
    pressed: false,
  });
  let stopped: OriginFinishOptions | undefined;
  let handle: OriginOperationHandle | undefined;

  /** Moves the page and the finger together until the last keyframe. */
  const follow = (
    held: OriginOperationHandle,
    { from, direction, keyframes }: GhostDrag,
    width: number,
  ) =>
    new Promise<void>((resolve) => {
      const began = performance.now();
      const end = keyframes.at(-1)!.at;
      let last = { time: began, progress: 0 };
      const frame = (now: number) => {
        if (stopped) return resolve();
        const progress = progressAt(keyframes, now - began);
        const seconds = Math.max(1, now - last.time) / 1000;
        held.update(progress, (progress - last.progress) / seconds);
        last = { time: now, progress };
        finger.x = (from.x + direction * progress) * width;
        if (now - began > end) resolve();
        else requestAnimationFrame(frame);
      };
      requestAnimationFrame(frame);
    });

  /** Plays one drag. Resolves with whether it ran to its end. */
  async function drag(action: OriginAction, path: GhostDrag) {
    const screen = options.screen();
    const origin = options.scene.nodes.value.find(
      (node) => node.state === "active",
    );
    if (stopped || !screen || !origin) return false;

    finger.x = path.from.x * screen.clientWidth;
    finger.y = path.from.y * screen.clientHeight;
    finger.visible = true;
    await sleep(380);
    if (stopped) return false;
    finger.pressed = true;
    await sleep(160);
    if (stopped) return false;

    handle = await options.scene.begin(origin.key, action);
    // Stopped while the page was mounting: there was nothing to let go of yet.
    if (stopped) void handle.finish(stopped);
    else await follow(handle, path, screen.clientWidth);
    if (stopped) return false;

    finger.pressed = false;
    const settled = handle.finish();
    await sleep(140);
    finger.visible = false;
    await settled;
    return !stopped;
  }

  /**
   * Lift the finger for good. A page it was holding settles as if a person had
   * let go, unless `finish` says how it should end.
   */
  function stop(finish: OriginFinishOptions = {}) {
    if (stopped) return;
    stopped = finish;
    finger.visible = false;
    finger.pressed = false;
    if (handle?.intent === "undecided") void handle.finish(finish);
  }

  return { finger, drag, stop };
}
