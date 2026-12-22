<script setup lang="ts">
import { mergeProps } from "vue";
import { useOriginGesture } from "../gesture/binding";
import type { OriginGestureProps } from "../gesture/types";

defineOptions({ name: "OriginGesture", inheritAttrs: false });

const props = withDefaults(defineProps<OriginGestureProps>(), {
  as: "div",
});

/*
 * Declares one gesture exactly where the developer writes it. Components that
 * cannot take an extra element bind `useOriginGesture()` to their own.
 */
const binding = useOriginGesture(() => props.gesture);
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
