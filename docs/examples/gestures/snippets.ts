import {
  anyOf,
  atScrollEdge,
  back,
  forward,
  gesture,
  originView,
  progress,
  slideLeft,
  slideRight,
  startedIn,
  useOriginGesture,
  velocity,
} from "@sugarcoat.sh/butter";
import { ref } from "vue";
import NextView from "./NextView.vue";
import { closeSheet } from "./sheet";

// #region sentence
const swipeBack = gesture.from
  .left("10%") // Where it may start
  .to.right() // Which way it moves
  .navigate(() => back()) // What it does
  .animate(slideRight); // How that looks
// #endregion sentence

const openNext = gesture.to
  .left()
  .navigate(() => forward(originView(NextView)))
  .animate(slideLeft);

// #region binding
const swipe = useOriginGesture([swipeBack, openNext]);
// #endregion binding

const list = ref<HTMLElement | null>(null);

// #region when
gesture.from
  .when(anyOf(startedIn(".sheet-handle"), atScrollEdge(list, "top")))
  .to.down();

gesture.from
  .when(({ point, bounds }) => point.localY > bounds.height / 2)
  .to.left();
// #endregion when

const drawer = ref<HTMLElement | null>(null);

// #region distance
gesture.to.right({ distance: "80%" });
gesture.to.right({ distance: () => drawer.value?.offsetWidth ?? 300 });
// #endregion distance

// #region navigate
gesture.to.right().navigate(({ canGoBack }) => (canGoBack ? back() : null));

gesture.to.left().navigate(async () => {
  const { default: view } = await import("./NextView.vue");
  return forward(originView(view));
});
// #endregion navigate

// #region complete
gesture.to.right().complete(anyOf(progress(40), velocity(50)));
// #endregion complete

// #region haptics
gesture.to
  .down()
  .navigate(() => back())
  .onArm(() => navigator.vibrate?.(6))
  .onCommit(() => navigator.vibrate?.(12))
  .animate(closeSheet);
// #endregion haptics

export { swipe };
