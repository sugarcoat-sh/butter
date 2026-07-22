<script setup lang="ts">
import { ref, type PropType } from "vue";
import type { RouteLocationRaw } from "vue-router";
import { createPointerGesture, shouldIgnoreGesture } from "./gestures";
import { useNativeRouter } from "./lifecycle";

defineOptions({ name: "NativeNavigator" });

const props = defineProps({
  siblings: {
    type: Array as PropType<RouteLocationRaw[]>,
    default: () => [],
  },
  edgeWidth: { type: Number, default: 28 },
});
const runtime = useNativeRouter();
const root = ref<HTMLElement | null>(null);
let candidate: "back" | "sibling" | null = null;

const gesture = createPointerGesture(
  () => root.value,
  runtime,
  async (direction) => {
    if (candidate === "back") return runtime.beginInteractive("pop");
    const current = runtime.router.currentRoute.value.fullPath;
    const index = props.siblings.findIndex(
      (route) => runtime.router.resolve(route).fullPath === current,
    );
    const nextIndex = index + (direction === "forward" ? 1 : -1);
    const target = props.siblings[nextIndex];
    if (index < 0 || !target) return null;
    return runtime.beginInteractive("sibling", target, {
      replace:
        runtime.router.resolve(target).meta.native?.siblingHistory !== "push",
      direction,
      presentation: "slide",
    });
  },
  (dx) => {
    const rtl =
      getComputedStyle(root.value ?? document.documentElement).direction ===
      "rtl";
    const logicalDx = rtl ? -dx : dx;
    if (candidate === "back") return logicalDx > 0 ? "back" : null;
    return logicalDx < 0 ? "forward" : "back";
  },
);

const gestureSettingAllowsNavigation = () =>
  runtime.router.currentRoute.value.meta.native?.gesture !== false;

function atLeadingEdge(event: PointerEvent) {
  const rect = root.value?.getBoundingClientRect();
  const rtl =
    getComputedStyle(root.value ?? document.documentElement).direction ===
    "rtl";
  return rect
    ? (rtl ? rect.right - event.clientX : event.clientX - rect.left) <=
        props.edgeWidth
    : false;
}

function captureDown(event: PointerEvent) {
  if (
    !event.isPrimary ||
    event.button !== 0 ||
    shouldIgnoreGesture(event.target)
  )
    return;
  if (
    !atLeadingEdge(event) ||
    !gestureSettingAllowsNavigation() ||
    !runtime.canGoBack.value
  )
    return;
  candidate = "back";
  gesture.down(event);
  // The application shell owns the physical back edge. Component-owned route
  // gestures retain priority everywhere else.
  event.stopPropagation();
}

function down(event: PointerEvent) {
  candidate =
    props.siblings.length && gestureSettingAllowsNavigation()
      ? "sibling"
      : null;
  if (candidate) gesture.down(event);
}
</script>

<template>
  <div
    ref="root"
    class="nvr-navigator"
    :data-native-can-go-back="String(runtime.canGoBack.value)"
    @pointerdown.capture="captureDown"
    @pointerdown="down"
    @pointermove="gesture.move"
    @pointerup="gesture.up"
    @pointercancel="gesture.cancel"
  >
    <slot />
  </div>
</template>
