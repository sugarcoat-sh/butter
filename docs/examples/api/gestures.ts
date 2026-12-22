import {
  allOf,
  anyOf,
  back,
  forward,
  gesture,
  nearEdge,
  originView,
  progress,
  slideLeft,
  slideRight,
  startedIn,
  useOriginGesture,
  velocity,
} from "@sugarcoat.sh/butter";
import NextView from "../gestures/NextView.vue";

// #region chain
const goBack = gesture.from
  .left("20%")
  .to.right({ threshold: 10 })
  .complete(anyOf(progress(40), velocity(50)))
  .navigate(({ canGoBack }) => (canGoBack ? back() : null))
  .onCommit(() => navigator.vibrate?.(10))
  .animate(slideRight);
// #endregion chain

// #region use
const open = useOriginGesture(
  gesture.to
    .left()
    .navigate(() => forward(originView(NextView)))
    .animate(slideLeft),
);
// #endregion use

// #region combine
gesture.from
  .when(allOf(startedIn(".card"), nearEdge("right", "50%")))
  .to.left();

gesture.to
  .right()
  .complete(anyOf(progress(40), ({ duration }) => duration < 150));
// #endregion combine

export { goBack, open };
