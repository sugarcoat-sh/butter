import { createApp } from "vue";
import { createNativeRouter } from "@native-vue-router/core";
import { createCapacitorAdapter } from "@native-vue-router/capacitor";
import { createElectronRendererAdapter } from "@native-vue-router/electron";
import App from "./App.vue";
import { demoAppValueKey } from "./compatibility-lab";
import { createPwaAdapter } from "./pwa";
import { router } from "./router";
import "./style.css";

const isElectron = navigator.userAgent.toLowerCase().includes("electron");
const capacitorPlatform = createCapacitorAdapter({
  haptics: true,
  exitAtRoot: true,
});
const platform = isElectron
  ? createElectronRendererAdapter()
  : capacitorPlatform.name !== "capacitor-web"
    ? capacitorPlatform
    : createPwaAdapter();

const nativeRouter = createNativeRouter({
  router,
  cache: { maxInactive: 4 },
  platform,
});

const app = createApp(App);
app.use(router);
app.use(nativeRouter);
app.provide(demoAppValueKey, "Injected from the demo application root");

await router.isReady();
app.mount("#app");
