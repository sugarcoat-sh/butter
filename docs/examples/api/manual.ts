import {
  back,
  forward,
  originView,
  slideLeft,
  slideRight,
  useOrigin,
} from "@sugarcoat.sh/butter";
import HomeView from "../getting-started/HomeView.vue";
import { scene } from "./scenes";

const origin = useOrigin();
const slider = document.querySelector<HTMLInputElement>("input")!;

// #region begin
const handle = await origin.begin(forward(originView(HomeView), slideLeft));

slider.oninput = () =>
  handle.update(handle.startProgress + slider.valueAsNumber);
slider.onchange = () => handle.finish();
// #endregion begin

// #region scene
const page = scene.nodes.value.find((node) => node.state === "active");
if (page?.previousNodeKey) await scene.perform(page.key, back(slideRight));
// #endregion scene
