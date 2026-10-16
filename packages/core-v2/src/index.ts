/**
 * Routeless, component-owned scene transitions and gesture recognition for Vue.
 *
 * The package renders flat, stable Vue component hosts and composes temporary
 * origin-relative operation frames. It does not depend on Vue Router or choose
 * a globally active view.
 *
 * Layers, from the bottom up:
 *
 * - `view/`         component recipes (`originView`)
 * - `choreography/` visual effects, presets, and effect compositing
 * - `actions/`      navigation intents and actions (`forward`, `back`, …)
 * - `scene/`        graph storage, transitions, compositor, settling spring
 * - `composables/`  node-scoped access to the owning scene (`useOrigin`)
 * - `gesture/`      builder, pointer tracking, and recognition
 * - `components/`   Vue renderers and gesture hosts
 *
 * @packageDocumentation
 */

export type { OriginRect } from "./shared/geometry";

export type * from "./view/types";
export { originView } from "./view/originView";

export type * from "./choreography/types";
export { defineOriginChoreography } from "./choreography/define";
export { normalizedEffect } from "./choreography/compose";
export { fade, slideLeft, slideRight } from "./choreography/presets";

export type * from "./actions/types";
export {
  above,
  back,
  forward,
  originAction,
  replace,
  under,
} from "./actions/actions";

export type * from "./scene/types";
export { createOriginScene } from "./scene/createOriginScene";

export type { OriginNodeScope, UseOrigin } from "./composables/useOrigin";
export { originNodeScopeKey, useOrigin } from "./composables/useOrigin";

export type * from "./gesture/types";
export { gesture } from "./gesture/builder";
export { useOriginGesture } from "./gesture/useOriginGesture";

export type * from "./components/types";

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
