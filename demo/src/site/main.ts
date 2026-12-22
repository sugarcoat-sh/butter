import { createApp } from "vue";
import "@fontsource/instrument-serif/400.css";
import "@fontsource/instrument-serif/400-italic.css";
import "@fontsource-variable/geist";
import "@fontsource-variable/geist-mono";
import "@sugarcoat.sh/butter/style.css";
import "./styles/base.css";
import "./demos/kit/app.css";
import "./demos/patterns/patterns.css";
import App from "./App.vue";
import { reveal } from "./lib/reveal";

createApp(App).directive("reveal", reveal).mount("#app");
