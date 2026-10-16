import { useOrigin } from "../composables/useOrigin";
import { touchActionFor } from "./direction";
import { recognizerPolicy } from "./policy";
import { GestureRecognizer } from "./recognizer";
import type {
  OriginGestureBinding,
  OriginGestureDefinition,
  OriginGestureOptions,
} from "./types";

/**
 * Install a component-owned pointer recognizer.
 *
 * Recognition is local to the element receiving these handlers. There is no
 * application-wide gesture table and no lookup of a currently active view.
 *
 * Builder definitions may independently describe their pointer-down region
 * and movement direction. Omitting `.from` recognizes pointer-down across the
 * whole element. The legacy options object remains supported; its `edge` is
 * inferred from the opposite side of its movement direction.
 *
 * Interactive controls and anything inside
 * `[data-origin-gesture="ignore"]` are ignored automatically. The recognizer
 * preserves native scrolling on the cross-axis through its returned style.
 *
 * @param definition - An immutable builder result or legacy recognizer options.
 * @returns Pointer handlers and required host styles.
 * @throws If called outside a component rendered by `OriginScene`.
 *
 * @example Builder-defined backward gesture
 * ```ts
 * const swipeBack = useOriginGesture(
 *   gesture
 *     .from.left("32px")
 *     .to.right()
 *     .navigate((context) => context.canGoBack ? back() : null)
 *     .animate(slideRight),
 * );
 * ```
 */
export function useOriginGesture(
  definition: OriginGestureDefinition | OriginGestureOptions,
): OriginGestureBinding {
  const policy = recognizerPolicy(definition);
  const recognizer = new GestureRecognizer(policy, useOrigin());

  return {
    style: {
      // Preserve native scrolling perpendicular to the declared gesture.
      touchAction: touchActionFor([policy.direction]),
      // OriginGesture is commonly the root returned by a view component.
      width: "100%",
      height: "100%",
    },
    onPointerdown: (event) => recognizer.pointerDown(event),
    onPointermove: (event) => void recognizer.pointerMove(event),
    onPointerup: (event) => void recognizer.pointerUp(event),
    onPointercancel: () => void recognizer.pointerCancel(),
  };
}
