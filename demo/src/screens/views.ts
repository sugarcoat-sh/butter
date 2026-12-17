import { originView } from "@sugarcoat-sh/butter";
import DetailScreen from "./DetailScreen.vue";
import HomeScreen from "./HomeScreen.vue";
import { itemAt } from "./data";

export const homeView = () =>
  originView(HomeScreen, undefined, { key: "home", name: "Home" });

export const detailView = (index: number, depth: number) =>
  originView(
    DetailScreen,
    { index, depth },
    { key: `detail-${index}`, name: itemAt(index).title },
  );
