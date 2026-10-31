/**
 * Routeless, component-owned scene transitions and gesture recognition for Vue.
 *
 * The package renders flat, stable Vue component hosts and composes temporary
 * origin-relative operation frames. It does not depend on Vue Router or choose
 * a globally active view.
 *
 * Modules, from the bottom up:
 *
 * - `shared`             geometry and environment helpers
 * - `choreography`       visual effects, presets, and effect compositing
 * - `navigation`         view recipes, intents, and actions (`forward`, …)
 * - `scene/graph`        the scene model and its history rules
 * - `scene/scene`        timing, measuring, compositing, `useOrigin`
 * - `gesture/definition` gesture types and the immutable builder
 * - `gesture/recognizer` pointer admission, tracking, and recognition
 * - `components/`        Vue renderers and gesture hosts
 *
 * @packageDocumentation
 */

export type { OriginRect } from "./shared";

export type {
  OriginChoreography,
  OriginChoreographyContext,
  OriginEffect,
  OriginEffectSet,
  OriginOperationIntent,
  OriginOperationPhase,
  OriginSpring,
} from "./choreography";
export {
  defineOriginChoreography,
  fade,
  normalizedEffect,
  slideLeft,
  slideRight,
} from "./choreography";

export type * from "./navigation";
export {
  above,
  back,
  forward,
  originAction,
  originView,
  replace,
  under,
} from "./navigation";

export type * from "./scene/types";
export type { OriginNodeScope, UseOrigin } from "./scene/scene";
export { OriginSceneError, type OriginSceneErrorCode } from "./scene/graph";
export {
  createOriginScene,
  originNodeScopeKey,
  useOrigin,
} from "./scene/scene";

export type * from "./gesture/definition";
export {
  allOf,
  anyOf,
  atScrollEdge,
  gesture,
  nearEdge,
  startedIn,
} from "./gesture/definition";
export { useOriginGesture } from "./gesture/recognizer";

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
