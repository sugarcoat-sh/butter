import type { Theme } from "vitepress";
import DefaultTheme from "vitepress/theme-without-fonts";
import "@fontsource-variable/geist";
import "@fontsource-variable/geist-mono";
import "@fontsource/instrument-serif";
import "@sugarcoat.sh/butter/style.css";
import Demo from "./Demo.vue";
import "./style.css";
import "./examples.css";

export default {
  extends: DefaultTheme,
  enhanceApp: ({ app }) => void app.component("Demo", Demo),
} satisfies Theme;
