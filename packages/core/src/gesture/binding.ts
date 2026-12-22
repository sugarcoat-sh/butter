import {
  computed,
  onScopeDispose,
  shallowRef,
  toValue,
  triggerRef,
  type MaybeRefOrGetter,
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
 * Bind any number of definitions to one host. Recognizers are kept per list
 * position, so re-rendering with new definition objects never interrupts a
 * gesture in progress; each change applies from the next pointer-down.
 */
export const useOriginGestures = (
  definitions: MaybeRefOrGetter<readonly OriginGestureDefinition[]>,
): OriginGestureBinding => {
  const origin = useOrigin();
  const recognizers: GestureRecognizer[] = [];

  /** Grow or shrink the recognizer list to match the current definitions. */
  const current = () => {
    const count = toValue(definitions).length;
    while (recognizers.length < count) {
      const index = recognizers.length;
      recognizers.push(
        new GestureRecognizer(() => toValue(definitions)[index]!, origin),
      );
    }
    for (const removed of recognizers.splice(count)) void removed.abandon();
    return recognizers;
  };

  // The host element, for scroll-edge state and selector scrollers.
  const host = shallowRef<HTMLElement | null>(null);
  // Last element passed to the ref callback, kept outside reactivity.
  let attached: HTMLElement | null = null;
  // Bumped by scroll events; touch-action re-reads scroll edges on change.
  const scrolled = shallowRef(0);
  const directional = supportsDirectionalPan();
  const atEdge = (definition: Pick<OriginGestureDefinition, "start">) => {
    const { start } = definition;
    if (start.kind !== "scroll-edge") return false;
    const element = host.value;
    if (!element && typeof start.scroller === "string") return true;
    return isAtScrollEdge(start.scroller, start.edge, element!);
  };
  // A string, so hosts re-render only when touch-action actually changes,
  // never merely because something scrolled.
  const touchAction = computed(() => {
    void scrolled.value;
    return touchActionFor(toValue(definitions), atEdge, directional);
  });
  const sharesScrollAxis = computed(() =>
    toValue(definitions).some(sharesScroll),
  );

  const style = computed(() => {
    const value = touchAction.value;
    return {
      width: "100%",
      height: "100%",
      // Native scrolling stays on every pan no gesture needs.
      touchAction: value,
      // Inherited by descendants through the package stylesheet, so nested
      // scroll containers (where browsers restart touch-action) keep it too.
      "--butter-touch-action": value,
    };
  });

  // A recognizer whose component unmounts mid-gesture cancels its operation.
  onScopeDispose(() => {
    for (const recognizer of recognizers.splice(0)) void recognizer.abandon();
  });

  // Only without directional touch-action do scroll-edge gestures need to
  // claim touches from JavaScript, the one path that blocks scrolling.
  const needsTouchmove = computed(() => sharesScrollAxis.value && !directional);

  const onTouchmove = (event: TouchEvent) => {
    if (!event.cancelable) return;
    // Ask every recognizer: each one may let go of the touch as it answers.
    let claimed = false;
    for (const recognizer of current())
      if (recognizer.claimTouch()) claimed = true;
    if (claimed) event.preventDefault();
  };
  const onScrollCapture = () => {
    scrolled.value += 1;
  };
  const listeners = computed(() => ({
    ...(sharesScrollAxis.value ? { onScrollCapture } : {}),
    ...(needsTouchmove.value ? { onTouchmove } : {}),
  }));

  return {
    get style() {
      return style.value;
    },
    get needsTouchmove() {
      return needsTouchmove.value;
    },
    get listeners() {
      return listeners.value as Record<string, (event: Event) => void>;
    },
    ref: (element) => {
      // Vue calls a function ref on every patch of its element, and some Vue
      // 3.5 releases call it with the render effect still tracking. So only
      // an actual change of element writes state, and nothing reactive is
      // read here; otherwise the host re-renders itself forever.
      const next = element instanceof HTMLElement ? element : null;
      if (next === attached) return;
      attached = next;
      host.value = next;
      triggerRef(scrolled);
    },
    onPointerdown: (event) => {
      for (const recognizer of current()) recognizer.pointerDown(event);
    },
    onPointermove: (event) => {
      for (const recognizer of current()) void recognizer.pointerMove(event);
    },
    onPointerup: (event) => {
      for (const recognizer of current()) void recognizer.pointerUp(event);
    },
    onPointercancel: () => {
      for (const recognizer of current()) void recognizer.pointerCancel();
    },
    onLostpointercapture: (event) => {
      for (const recognizer of current())
        void recognizer.pointerCaptureLost(event);
    },
    onTouchmove,
  };
};

/**
 * Install a component-owned pointer recognizer.
 *
 * Recognition is local to the element receiving these handlers. There is no
 * application-wide gesture table and no lookup of a currently active view.
 *
 * Builder definitions may independently describe their pointer-down region
 * and movement direction. Omitting `.from` recognizes pointer-down across the
 * whole element.
 *
 * Interactive controls and anything inside
 * `[data-origin-gesture="ignore"]` are ignored automatically. The recognizer
 * preserves native scrolling on the cross-axis through its returned style.
 *
 * @param definition - An immutable builder result, or a ref or getter
 * returning one. A changed definition applies from the next pointer-down.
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
  definition: MaybeRefOrGetter<OriginGestureDefinition>,
): OriginGestureBinding {
  return useOriginGestures(() => [toValue(definition)]);
}
