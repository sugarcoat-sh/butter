export * from "./types";
export * from "./runtime";
export * from "./components";
export * from "./profiler";
import "./style.css";

declare module "@vue/runtime-core" {
  interface ComponentCustomProperties {
    $nativeRouter: import("./types").NativeRouterRuntime;
  }
}
