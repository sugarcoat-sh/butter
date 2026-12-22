import {
  computed,
  onScopeDispose,
  shallowRef,
  toValue,
  triggerRef,
  type ComputedRef,
  type MaybeRefOrGetter,
  type VNode,
} from "vue";
import { useOrigin } from "../scene/origin";
import { isAtScrollEdge } from "./geometry";
import { GestureRecognizer } from "./recognizer";
import {
  sharesScroll,
  supportsDirectionalPan,
  touchActionFor,
} from "./touch-action";
import type { OriginGestureBinding, OriginGestureDefinition } from "./types";

/**
 * Recognize one or more gestures on an element of the calling component.
 *
 * Returns the props that element needs; `v-bind` them. They leave `ref`,
 * `class`, and further `style` and listeners to the element itself.
 *
 * Recognition is local to that element. There is no application-wide gesture
 * table and no lookup of a currently active view.
 *
 * Interactive controls and anything inside
 * `[data-origin-gesture="ignore"]` are ignored automatically, and native
 * scrolling keeps every pan that no gesture needs.
 *
 * @param gestures - One builder result or a list, or a ref or getter returning
 * either. A change, including of the list's length, applies from the next
 * pointer-down and never interrupts a gesture in progress.
 * @returns Reactive props for the gesture host.
 * @throws If called outside a component rendered by `OriginScene`.
 *
 * @example
 * ```vue
 * <script setup lang="ts">
 * const swipeBack = useOriginGesture(
 *   gesture
 *     .from.left("32px")
 *     .to.right()
 *     .navigate((context) => (context.canGoBack ? back() : null))
 *     .animate(slideRight),
 * );
 * </script>
 *
 * <template>
 *   <article v-bind="swipeBack">…</article>
 * </template>
 * ```
 */
export function useOriginGesture(
  gestures: MaybeRefOrGetter<
    OriginGestureDefinition | readonly OriginGestureDefinition[]
  >,
): ComputedRef<OriginGestureBinding> {
  const origin = useOrigin();
  const definitions = (): readonly OriginGestureDefinition[] => {
    const value = toValue(gestures);
    return "kind" in value ? [value] : value;
  };

  // Recognizers are kept per list position, so re-rendering with new
  // definition objects never interrupts a gesture in progress.
  const recognizers: GestureRecognizer[] = [];
  /** Grow or shrink the recognizer list to match the current definitions. */
  const current = () => {
    const count = definitions().length;
    while (recognizers.length < count) {
      const index = recognizers.length;
      recognizers.push(
        new GestureRecognizer(() => definitions()[index]!, origin),
      );
    }
    for (const removed of recognizers.splice(count)) void removed.abandon();
    return recognizers;
  };
  // A recognizer whose component unmounts mid-gesture cancels its operation.
  onScopeDispose(() => {
    for (const recognizer of recognizers.splice(0)) void recognizer.abandon();
  });

  // The host element, for scroll-edge state and selector scrollers.
  const host = shallowRef<HTMLElement | null>(null);
  // Bumped by scroll events; touch-action re-reads scroll edges on change.
  const scrolled = shallowRef(0);
  const directional = supportsDirectionalPan();
  const atEdge = ({ start }: Pick<OriginGestureDefinition, "start">) => {
    if (start.kind !== "scroll-edge") return false;
    // Until the host mounts, a selector has nothing to search.
    if (!host.value && typeof start.scroller === "string") return true;
    return isAtScrollEdge(start.scroller, start.edge, host.value!);
  };
  // A string, so hosts re-render only when touch-action actually changes,
  // never merely because something scrolled.
  const touchAction = computed(() => {
    void scrolled.value;
    return touchActionFor(definitions(), atEdge, directional);
  });
  const sharesScrollAxis = computed(() => definitions().some(sharesScroll));

  const always = {
    onPointerdown: (event: PointerEvent) => {
      for (const recognizer of current()) recognizer.pointerDown(event);
    },
    onPointermove: (event: PointerEvent) => {
      for (const recognizer of current()) void recognizer.pointerMove(event);
    },
    onPointerup: (event: PointerEvent) => {
      for (const recognizer of current()) void recognizer.pointerUp(event);
    },
    onPointercancel: () => {
      for (const recognizer of current()) void recognizer.pointerCancel();
    },
    onLostpointercapture: (event: PointerEvent) => {
      for (const recognizer of current())
        void recognizer.pointerCaptureLost(event);
    },
    onVnodeMounted: ({ el }: VNode) => {
      host.value = el instanceof HTMLElement ? el : null;
      triggerRef(scrolled);
    },
    onVnodeBeforeUnmount: ({ el }: VNode) => {
      if (host.value === el) host.value = null;
    },
  };
  const onScrollCapture = () => {
    scrolled.value += 1;
  };
  const onTouchmove = (event: TouchEvent) => {
    if (!event.cancelable) return;
    // Ask every recognizer: each one may let go of the touch as it answers.
    let claimed = false;
    for (const recognizer of current())
      if (recognizer.claimTouch()) claimed = true;
    if (claimed) event.preventDefault();
  };

  return computed(() => ({
    style: {
      width: "100%",
      height: "100%",
      // Native scrolling stays on every pan no gesture needs.
      touchAction: touchAction.value,
      // Inherited by descendants through the package stylesheet, so nested
      // scroll containers (where browsers restart touch-action) keep it too.
      "--butter-touch-action": touchAction.value,
    },
    ...always,
    // Only gestures that share an axis with scrolling watch their scroller.
    ...(sharesScrollAxis.value && { onScrollCapture }),
    // Without directional touch-action they must claim touches from
    // JavaScript. It is the one path that makes the browser wait for a
    // listener on every touch move, so nothing else attaches it.
    ...(sharesScrollAxis.value && !directional && { onTouchmove }),
  }));
}
