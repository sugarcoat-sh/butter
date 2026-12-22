import { computed } from "vue";
import { useOrigin, type OriginView } from "@sugarcoat.sh/butter";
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

  return {
    canGoBack: origin.canGoBack,
    // The surface accepts a changing list, so disabled gestures are left out.
    gestures: computed(() =>
      [forwardGesture.value, backGesture.value].filter(
        (definition) => definition !== null,
      ),
    ),
    push: (view: OriginView = next()) => origin.tryPerform(pushAction(view)),
    pop: () => origin.tryPerform(backAction()),
  };
}
