import { createOriginScene, originView } from "@sugarcoat.sh/butter";
import HomeView from "../getting-started/HomeView.vue";
import ProfileView from "../getting-started/ProfileView.vue";

// #region create
const scene = createOriginScene({ initial: originView(HomeView) });
// #endregion create

// #region view
const profile = originView(
  ProfileView,
  { name: "Ada" },
  { key: "profile-ada", name: "Profile" },
);
// #endregion view

export { profile, scene };
