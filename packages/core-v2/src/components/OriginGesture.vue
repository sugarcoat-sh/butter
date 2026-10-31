<script setup lang="ts">
import type { OriginGestureProps } from "../gesture/definition";
import { useOriginGesture } from "../gesture/recognizer";

defineOptions({ name: "OriginGesture", inheritAttrs: false });

const props = withDefaults(defineProps<OriginGestureProps>(), {
  as: "div",
});

/*
 * This convenience component makes the declaration live exactly where the
 * developer writes it. `useOriginGesture()` is also public for components that
 * cannot accept an extra wrapper element. A new `gesture` prop applies from
 * the next pointer-down.
 */
const gesture = useOriginGesture(() => props.gesture);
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
    @lostpointercapture="gesture.onLostpointercapture"
    @touchmove="gesture.onTouchmove"
  >
    <slot />
  </component>
</template>
