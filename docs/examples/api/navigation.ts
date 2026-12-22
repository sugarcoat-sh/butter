import {
  back,
  forward,
  originView,
  replace,
  slideLeft,
  slideRight,
  useOrigin,
} from "@sugarcoat.sh/butter";
import HomeView from "../getting-started/HomeView.vue";
import ProfileView from "../getting-started/ProfileView.vue";
import { openSheet } from "../gestures/sheet";

// #region use
const origin = useOrigin();

const open = () => origin.tryPerform(forward(originView(HomeView), slideLeft));
// #endregion use

// #region forward
forward(originView(ProfileView, { name: "Ada" }), slideLeft);
// #endregion forward

// #region back
back(slideRight);
// #endregion back

// #region replace
replace(originView(HomeView), slideLeft);
// #endregion replace

// #region placement
forward(originView(HomeView), openSheet, { placement: "under" });
// #endregion placement

export { open };
