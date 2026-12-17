<script setup lang="ts">
import type { OriginGestureSurfaceProps } from "../gesture/definition";
import { useOriginGestures } from "../gesture/recognizer";

defineOptions({ name: "OriginGestureSurface", inheritAttrs: false });

const props = withDefaults(defineProps<OriginGestureSurfaceProps>(), {
  as: "div",
});

/*
 * All interaction policy belongs to the component that built the definitions.
 * This convenience host only installs them, combines their browser scrolling
 * requirements, and forwards a pointer sequence to every recognizer.
 */
const surface = useOriginGestures(() => props.gestures);
</script>

<template>
  <component
    :is="as"
    :ref="surface.ref"
    v-bind="{ ...$attrs, ...surface.listeners }"
    class="vitrine-gesture"
    :style="[$attrs.style, surface.style]"
    @pointerdown="surface.onPointerdown"
    @pointermove="surface.onPointermove"
    @pointerup="surface.onPointerup"
    @pointercancel="surface.onPointercancel"
    @lostpointercapture="surface.onLostpointercapture"
  >
    <slot />
  </component>
</template>
