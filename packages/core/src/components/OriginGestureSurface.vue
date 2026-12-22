<script setup lang="ts">
import { mergeProps } from "vue";
import { useOriginGesture } from "../gesture/binding";
import type { OriginGestureSurfaceProps } from "../gesture/types";

defineOptions({ name: "OriginGestureSurface", inheritAttrs: false });

const props = withDefaults(defineProps<OriginGestureSurfaceProps>(), {
  as: "div",
});

/*
 * All interaction policy belongs to the component that built the definitions.
 * This host only installs them on one element.
 */
const binding = useOriginGesture(() => props.gestures);
</script>

<template>
  <!-- Merged last: the binding's touch-action must win over a caller's. -->
  <component
    :is="as"
    class="butter-gesture"
    v-bind="mergeProps($attrs, binding)"
  >
    <slot />
  </component>
</template>
