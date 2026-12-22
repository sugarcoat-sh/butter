import { computed } from "vue";
import {
  back,
  defineOriginChoreography,
  forward,
  gesture,
  reverseChoreography,
  type OriginAction,
  type OriginGestureDefinition,
  type OriginView,
} from "@sugarcoat.sh/butter";
import type { GestureConfig } from "./config";
import { backDirection, backPlacement, forwardDirection } from "./directions";
import { effectAt, transitionMotion } from "./motion";
import { config } from "./store";

/*
 * The live transition. It is created once, but every property reads the
 * reactive config when the scene asks for it, so edits apply immediately, even
 * to an operation that is already in flight.
 */
const motion = computed(() => transitionMotion(config));

export const transition = defineOriginChoreography({
  name: "playground",
  get commitThreshold() {
    return config.release.progress / 100;
  },
  get commitVelocity() {
    return config.release.velocity / 100;
  },
  effects: (context) => ({
    source: effectAt(motion.value.source, context.progress),
    target: effectAt(motion.value.target, context.progress),
  }),
});

/** Back retraces the forward transition exactly. */
export const transitionBack = reverseChoreography(transition, {
  name: "playground-back",
});

export function pushAction(target: OriginView): OriginAction {
  return forward(target, transition, { placement: config.placement });
}

export function backAction(): OriginAction {
  return back(transitionBack, { placement: backPlacement(config.placement) });
}

function startFrom({ from, edgeSize }: GestureConfig) {
  return from === "anywhere"
    ? gesture.from.anywhere()
    : gesture.from[from](edgeSize);
}

function recognition() {
  const { threshold, axisDominance, progressFrom } = config.gestures;
  return { threshold, axisDominance, progressFrom };
}

/**
 * Gesture that pushes `next()` with the live transition. Recomputed whenever
 * the config changes; the scene picks it up from the next pointer-down.
 */
export function useForwardGesture(next: () => OriginView) {
  return computed<OriginGestureDefinition | null>(() => {
    const settings = config.gestures.forward;
    if (!settings.enabled) return null;
    return startFrom(settings)
      .to[forwardDirection(config.enterFrom)](recognition())
      .navigate(() => forward(next(), { placement: config.placement }))
      .animate(transition);
  });
}

/** Gesture that pops back to the retained previous screen. */
export function useBackGesture() {
  return computed<OriginGestureDefinition | null>(() => {
    const settings = config.gestures.back;
    if (!settings.enabled) return null;
    const placement = backPlacement(config.placement);
    return startFrom(settings)
      .to[backDirection(config.enterFrom)](recognition())
      .navigate((context) => (context.canGoBack ? back({ placement }) : null))
      .animate(transitionBack);
  });
}
