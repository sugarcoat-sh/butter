import { inject, type InjectionKey } from "vue";
import {
  back,
  forward,
  gesture,
  slideLeft,
  slideRight,
  useOrigin,
  type OriginAction,
  type OriginGestureDefinition,
  type OriginView,
} from "@sugarcoat.sh/butter";

/** A short tick where the platform allows it (Android Chrome). */
export const haptic = (ms = 8) => {
  try {
    navigator.vibrate?.(ms);
  } catch {
    // Not permitted outside a user gesture; feedback is best-effort.
  }
};

export interface StackNavOptions {
  /** Replaces the default drag-right-anywhere back gesture. */
  backGesture?: OriginGestureDefinition;
}

/** Lets a demo swap the gestures of every screen in its scene. */
export const stackNavKey: InjectionKey<StackNavOptions> = Symbol("stack-nav");

/**
 * The standard stack for the in-phone demo apps: drag left anywhere to open
 * `next`, drag right anywhere to go back, plus `push`/`pop` for taps.
 * Every gesture is declared here, by the screen that owns it.
 */
export function useStackNav(next?: () => OriginView) {
  const origin = useOrigin();
  // An origin runs one outgoing operation at a time; ignore taps while busy.
  const run = (action: OriginAction) =>
    origin.perform(action).catch(() => false);

  const options = inject(stackNavKey, {});
  const gestures: OriginGestureDefinition[] = [
    options.backGesture ??
      gesture.to
        .right()
        .navigate((context) => (context.canGoBack ? back() : null))
        .onCommit(() => haptic())
        .animate(slideRight),
  ];
  if (next)
    gestures.unshift(
      gesture.to
        .left()
        .navigate(() => forward(next()))
        .onCommit(() => haptic())
        .animate(slideLeft),
    );

  return {
    origin,
    canGoBack: origin.canGoBack,
    gestures,
    push: (view: OriginView) => run(forward(view, slideLeft)),
    pop: () => run(back(slideRight)),
  };
}
