import {
  back,
  forward,
  slideLeft,
  slideRight,
  type OriginAction,
  type OriginOperationHandle,
  type OriginScene,
} from "@sugarcoat.sh/butter";
import { reactive } from "vue";
import { prefersReducedMotion, sleep } from "../../lib/inView";
import { detailView } from "../kit/views";

/** Where the ghost finger is, in pixels inside the phone screen. */
export interface Finger {
  x: number;
  y: number;
  visible: boolean;
  pressed: boolean;
}

export interface Keyframe {
  /** Milliseconds from the start of the drag. */
  at: number;
  progress: number;
}

class Stopped extends Error {}

const easeInOut = (t: number) =>
  t < 0.5 ? 4 * t * t * t : 1 - (-2 * t + 2) ** 3 / 2;

/**
 * Drives a scene with scripted drags through the same public operation API a
 * gesture uses (`begin`, `update`, `finish`), so the phone shows real
 * interactive transitions, springs and all, until a person takes over.
 */
export function createGhost(options: {
  scene: OriginScene;
  screen: () => HTMLElement | null;
  /** Resolves once the demo is on screen and the tab is visible. */
  whenVisible: () => Promise<void>;
}) {
  const finger = reactive<Finger>({
    x: 0,
    y: 0,
    visible: false,
    pressed: false,
  });
  let stopped = false;
  let handle: OriginOperationHandle | undefined;

  const check = () => {
    if (stopped) throw new Stopped();
  };
  const wait = async (ms: number) => {
    await sleep(ms);
    check();
  };

  const activeKey = () =>
    options.scene.nodes.value.find((node) => node.state === "active")?.key;

  async function drag(
    action: OriginAction,
    start: { x: number; y: number },
    direction: 1 | -1,
    keyframes: Keyframe[],
  ) {
    const screen = options.screen();
    const origin = activeKey();
    if (!screen || !origin) return;
    const width = screen.clientWidth;
    const height = screen.clientHeight;

    finger.x = start.x * width;
    finger.y = start.y * height;
    finger.visible = true;
    await wait(380);
    finger.pressed = true;
    await wait(160);

    handle = await options.scene.begin(origin, action);
    check();

    await new Promise<void>((resolve, reject) => {
      const began = performance.now();
      let last = { time: began, progress: 0 };
      const frame = (now: number) => {
        if (stopped) return reject(new Stopped());
        const elapsed = now - began;
        const index = keyframes.findIndex((k) => k.at >= elapsed);
        const to = keyframes[index === -1 ? keyframes.length - 1 : index]!;
        const from = keyframes[Math.max(0, index - 1)]!;
        const span = to.at - from.at || 1;
        const t = Math.min(1, Math.max(0, (elapsed - from.at) / span));
        const progress =
          index === -1
            ? to.progress
            : from.progress + (to.progress - from.progress) * easeInOut(t);
        const dt = Math.max(1, now - last.time) / 1000;
        const velocity = (progress - last.progress) / dt;
        last = { time: now, progress };
        handle!.update(progress, velocity);
        finger.x = (start.x + direction * progress) * width;
        if (index === -1) resolve();
        else requestAnimationFrame(frame);
      };
      requestAnimationFrame(frame);
    });

    finger.pressed = false;
    const settled = handle.finish();
    await wait(140);
    finger.visible = false;
    await settled;
    handle = undefined;
    check();
  }

  async function run() {
    if (prefersReducedMotion()) return;
    try {
      await wait(1400);
      for (;;) {
        // 1. Peek at the featured item, change our mind, let it spring home.
        await options.whenVisible();
        await drag(forward(detailView(0), slideLeft), { x: 0.86, y: 0.6 }, -1, [
          { at: 0, progress: 0 },
          { at: 520, progress: 0.34 },
          { at: 820, progress: 0.3 },
          { at: 1250, progress: 0.06 },
          { at: 1400, progress: 0.04 },
        ]);
        await wait(900);

        // 2. Commit with a flick.
        await options.whenVisible();
        await drag(
          forward(detailView(0), slideLeft),
          { x: 0.88, y: 0.58 },
          -1,
          [
            { at: 0, progress: 0 },
            { at: 380, progress: 0.18 },
            { at: 620, progress: 0.46 },
          ],
        );
        await wait(2000);

        // 3. Swipe back from the left: the home screen was never unmounted.
        await options.whenVisible();
        await drag(back(slideRight), { x: 0.1, y: 0.5 }, 1, [
          { at: 0, progress: 0 },
          { at: 500, progress: 0.4 },
          { at: 760, progress: 0.58 },
        ]);
        await wait(2400);
      }
    } catch (error) {
      if (!(error instanceof Stopped)) throw error;
    }
  }

  /** Hand control to the person: settle whatever the ghost was holding. */
  function stop() {
    if (stopped) return;
    stopped = true;
    finger.visible = false;
    finger.pressed = false;
    if (handle?.intent === "undecided") void handle.finish();
  }

  return {
    finger,
    start: () => void run(),
    /** One scripted drag on its own; resolves quietly if stopped. */
    drag: (...args: Parameters<typeof drag>) =>
      drag(...args).catch((error) => {
        if (!(error instanceof Stopped)) throw error;
      }),
    stop,
    get stopped() {
      return stopped;
    },
  };
}
