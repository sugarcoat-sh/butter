import { originView } from "@sugarcoat.sh/butter";
import DetailScreen from "./DetailScreen.vue";
import HomeScreen from "./HomeScreen.vue";
import { pastryAt } from "./data";

export const homeView = () =>
  originView(HomeScreen, undefined, { key: "home", name: "Home" });

export const detailView = (index: number) =>
  originView(
    DetailScreen,
    { index },
    { key: `detail-${pastryAt(index).id}`, name: pastryAt(index).name },
  );
