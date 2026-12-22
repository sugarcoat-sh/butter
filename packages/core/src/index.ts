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
 * - `defaults`           values used where an option is not set
 * - `choreography`       visual effects, presets, and effect compositing
 * - `release`            whether a released operation commits
 * - `navigation`         view recipes, intents, and actions (`forward`, …)
 * - `scene/graph`        the scene model and its history rules
 * - `scene/compositor`   the inline style each node's effects collapse into
 * - `scene/spring`       the settling spring
 * - `scene/diagnostics`  debug-only continuity checks and timings
 * - `scene/scene`        mounting, measuring, and settling operations
 * - `scene/origin`       `useOrigin`, a component's access to its own node
 * - `gesture/geometry`   directions, lengths, and edges of a gesture host
 * - `gesture/predicates` start and release predicates (`atScrollEdge`, …)
 * - `gesture/builder`    the immutable `gesture` builder
 * - `gesture/touch-action`, `gesture/tracker`, `gesture/recognizer`
 *                        native scrolling, movement, and recognition
 * - `gesture/binding`    `useOriginGesture`, a recognizer on an element
 * - `components/`        Vue renderers and gesture hosts
 *
 * @packageDocumentation
 */

export type { OriginRect } from "./shared";
export { originDefaults } from "./defaults";

export type {
  OriginChoreography,
  OriginChoreographyContext,
  OriginEffect,
  OriginEffectSet,
  OriginOperationIntent,
  OriginOperationPhase,
  OriginSpring,
} from "./choreography";
export type { ReverseChoreographyOptions } from "./choreography";
export {
  defineOriginChoreography,
  fade,
  normalizedEffect,
  reverseChoreography,
  slideLeft,
  slideRight,
} from "./choreography";

export type * from "./navigation";
export { back, forward, originView, replace } from "./navigation";

export type * from "./scene/types";
export { OriginSceneError, type OriginSceneErrorCode } from "./scene/graph";
export { createOriginScene } from "./scene/scene";
export {
  originNodeScopeKey,
  useOrigin,
  type OriginNodeScope,
  type UseOrigin,
} from "./scene/origin";

export type * from "./gesture/types";
export { gesture } from "./gesture/builder";
export {
  allOf,
  anyOf,
  atScrollEdge,
  nearEdge,
  progress,
  startedIn,
  velocity,
} from "./gesture/predicates";
export { useOriginGesture } from "./gesture/binding";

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

import OriginSceneComponent from "./components/OriginScene.vue";
import type { OriginScene as OriginSceneModel } from "./scene/types";

/**
 * Renderer for an `OriginScene`. Every live view is mounted as a stable,
 * absolutely positioned sibling beneath this component.
 */
export const OriginScene = OriginSceneComponent;
/**
 * A scene created by `createOriginScene()`. The type shares its name with the
 * renderer component, so `import { OriginScene }` provides both.
 */
export type OriginScene = OriginSceneModel;

// Makes the library build emit dist/style.css. Applications should import the
// explicit `@sugarcoat.sh/butter/style.css` export as shown in the README.
import "./style.css";
