import {
  computed,
  onScopeDispose,
  shallowRef,
  toValue,
  triggerRef,
  watchPostEffect,
  type ComputedRef,
  type MaybeRefOrGetter,
  type VNode,
} from "vue";
import { useOrigin } from "../scene/origin";
import { admitsScrollEdge, scrollerElement } from "./geometry";
import { GestureRecognizer } from "./recognizer";
import {
  sharesScroll,
  supportsDirectionalPan,
  touchActionFor,
} from "./touch-action";
import type { OriginGestureBinding, OriginGestureDefinition } from "./types";

/** Inherited `touch-action`, which the package stylesheet applies. */
const TOUCH_ACTION = "--butter-touch-action";

/**
 * Recognize one or more gestures on an element of the calling component.
 *
 * Returns the props that element needs; `v-bind` them. They leave `ref`,
 * `class`, and further `style` and listeners to the element itself.
 *
 * Recognition is local to that element. There is no application-wide gesture
 * table and no lookup of a currently active view.
 *
 * Form controls and anything inside `[data-origin-gesture="ignore"]` never
 * start a gesture; `data-origin-gesture="allow"` lets a form control start
 * one. Native scrolling keeps every pan that no gesture needs.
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
  /** `touch-action` for touches that land in `area`. */
  const touchActionIn = (area: HTMLElement | null) => {
    void scrolled.value;
    return touchActionFor(
      definitions(),
      ({ start }) =>
        start.kind === "scroll-edge" &&
        admitsScrollEdge(
          scrollerElement(start.scroller, host.value),
          start.edge,
          area,
        ),
      directional,
    );
  };
  // A string, so hosts re-render only when touch-action actually changes,
  // never merely because something scrolled.
  const touchAction = computed(() => touchActionIn(host.value));
  const sharesScrollAxis = computed(() => definitions().some(sharesScroll));

  // A scroller inside the host scrolls freely while away from its edge, though
  // the host around it still belongs to the gesture. The package stylesheet
  // applies this property to the scroller and everything in it.
  let scrollers = new Map<HTMLElement, string>();
  watchPostEffect(() => {
    const next = new Map<HTMLElement, string>();
    if (directional)
      for (const { start } of definitions()) {
        if (start.kind !== "scroll-edge") continue;
        const scroller = scrollerElement(start.scroller, host.value);
        if (
          scroller instanceof HTMLElement &&
          scroller !== host.value &&
          host.value?.contains(scroller)
        )
          next.set(scroller, touchActionIn(scroller));
      }
    for (const scroller of scrollers.keys())
      if (!next.has(scroller)) scroller.style.removeProperty(TOUCH_ACTION);
    for (const [scroller, value] of next)
      if (scrollers.get(scroller) !== value)
        scroller.style.setProperty(TOUCH_ACTION, value);
    scrollers = next;
  });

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
      [TOUCH_ACTION]: touchAction.value,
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
