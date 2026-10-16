<script setup lang="ts">
import { useOriginGesture } from "../gesture/recognizer";
import type { OriginGestureProps } from "../gesture/definition";

defineOptions({ name: "OriginGesture", inheritAttrs: false });

const props = withDefaults(defineProps<OriginGestureProps>(), {
  as: "div",
});

/*
 * This convenience component makes the declaration live exactly where the
 * developer writes it. `useOriginGesture()` is also public for components that
 * cannot accept an extra wrapper element. Props are read once, at setup; the
 * legacy `action` prop is read lazily so it may change.
 */
const gesture = useOriginGesture(
  props.gesture ?? {
    direction: props.direction,
    edge: props.edge,
    threshold: props.threshold,
    action: (context) => props.action?.(context),
  },
);
</script>

<template>
  <component
    :is="as"
    v-bind="$attrs"
    class="nvo-gesture"
    :style="gesture.style"
    @pointerdown="gesture.onPointerdown"
    @pointermove="gesture.onPointermove"
    @pointerup="gesture.onPointerup"
    @pointercancel="gesture.onPointercancel"
  >
    <slot />
  </component>
</template>
