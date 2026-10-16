import type { MaybeOriginAction } from "../actions/types";
import type {
  OriginGestureDefinition,
  OriginGestureDirection,
} from "../gesture/types";
import type { OriginContext, OriginScene } from "../scene/types";

/** Props shared by both `OriginGesture` declaration styles. */
export interface OriginGestureBaseProps {
  /**
   * Native HTML tag rendered as the gesture host.
   *
   * @defaultValue `"div"`
   */
  as?: string;
}

/** Builder-definition props accepted by the `OriginGesture` component. */
export interface OriginGestureDefinitionProps extends OriginGestureBaseProps {
  /** Immutable definition produced by the {@link gesture} builder. */
  gesture: OriginGestureDefinition;
  /** Builder definitions already contain direction. */
  direction?: never;
  /** Builder definitions already contain their start policy. */
  edge?: never;
  /** Builder definitions already contain recognition tuning. */
  threshold?: never;
  /** Builder definitions already contain their navigation factory. */
  action?: never;
}

/** Legacy option props accepted by the `OriginGesture` component. */
export interface OriginGestureLegacyProps extends OriginGestureBaseProps {
  /** Legacy component declarations do not provide a builder definition. */
  gesture?: never;
  /** Direction in which pointer movement advances operation progress. */
  direction: OriginGestureDirection;
  /**
   * Eligible pointer-down width in CSS pixels from the host's starting edge.
   * Omit it to allow the full component surface.
   */
  edge?: number;
  /**
   * Directed movement required before capture.
   *
   * @defaultValue `8`
   */
  threshold?: number;
  /** Node-local action factory invoked only after recognition succeeds. */
  action(context: OriginContext): MaybeOriginAction;
}

/**
 * Public props accepted by the `OriginGesture` convenience component.
 *
 * Prefer the builder-definition form. The legacy direction/action form remains
 * available for compatibility.
 */
export type OriginGestureProps =
  OriginGestureDefinitionProps | OriginGestureLegacyProps;

/** Public props accepted by the multi-definition gesture surface component. */
export interface OriginGestureSurfaceProps {
  /**
   * Native HTML tag rendered as the shared gesture host.
   *
   * @defaultValue `"div"`
   */
  as?: string;
  /**
   * Complete immutable definitions installed on the shared host.
   *
   * The surface adds no start, direction, completion, navigation, or animation
   * policy. Definitions should be created by the owning page component.
   */
  gestures: readonly OriginGestureDefinition[];
}

/** Public props accepted by the `OriginScene` renderer component. */
export interface OriginSceneProps {
  /** Scene instance whose flat component nodes should be rendered. */
  scene: OriginScene;
}
