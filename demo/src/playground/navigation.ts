import { computed } from "vue";
import {
  useOrigin,
  type OriginAction,
  type OriginView,
} from "@sugarcoat.sh/butter";
import {
  backAction,
  pushAction,
  useBackGesture,
  useForwardGesture,
} from "./transition";

/**
 * Wire a simulator screen to the live transition: gestures for its gesture
 * surface plus `push`/`pop` for buttons.
 *
 * @param next - The screen a forward gesture pushes.
 */
export function useScreenNavigation(next: () => OriginView) {
  const origin = useOrigin();
  const forwardGesture = useForwardGesture(next);
  const backGesture = useBackGesture();

  // An origin runs one outgoing operation at a time; ignore taps while busy.
  const run = (action: OriginAction) =>
    origin.perform(action).catch(() => false);

  return {
    canGoBack: origin.canGoBack,
    // The surface accepts a changing list, so disabled gestures are left out.
    gestures: computed(() =>
      [forwardGesture.value, backGesture.value].filter(
        (definition) => definition !== null,
      ),
    ),
    push: (view: OriginView = next()) => run(pushAction(view)),
    pop: () => run(backAction()),
  };
}
