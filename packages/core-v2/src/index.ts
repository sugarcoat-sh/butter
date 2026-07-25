/**
 * Routeless, component-owned scene transitions and gesture recognition for Vue.
 *
 * The package renders flat, stable Vue component hosts and composes temporary
 * origin-relative operation frames. It does not depend on Vue Router or choose
 * a globally active view.
 *
 * @packageDocumentation
 */

export * from "./types";
export * from "./scene";
export * from "./motion";
export * from "./gesture";
export * from "./lifecycle";

/**
 * Convenience component that binds one `useOriginGesture()` recognizer to a
 * rendered HTML element. See `OriginGestureProps` for its public props.
 */
export { default as OriginGesture } from "./components/OriginGesture.vue";

/**
 * Policy-neutral host for multiple completed gesture definitions. The owning
 * page builds each definition; this component only installs their recognizers
 * and forwards pointer events across the shared surface.
 */
export { default as OriginGestureSurface } from "./components/OriginGestureSurface.vue";

/**
 * Renderer for an `OriginScene`. Every live view is mounted as a stable,
 * absolutely positioned sibling beneath this component.
 */
export { default as OriginScene } from "./components/OriginScene.vue";

// Makes the library build emit dist/style.css. Applications should import the
// explicit `@native-vue-router/core-v2/style.css` export as shown in the README.
import "./style.css";
