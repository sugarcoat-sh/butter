<script setup lang="ts">
import { computed } from "vue";
import { touchActionFor } from "../gesture/direction";
import { useOriginGesture } from "../gesture/useOriginGesture";
import type { OriginGestureSurfaceProps } from "./types";

defineOptions({ name: "OriginGestureSurface", inheritAttrs: false });

const props = withDefaults(defineProps<OriginGestureSurfaceProps>(), {
  as: "div",
});

/*
 * All interaction policy belongs to the component that built the definitions.
 * This convenience host only installs them, combines their browser scrolling
 * requirements, and forwards a pointer sequence to every recognizer.
 */
const bindings = props.gestures.map((definition) =>
  useOriginGesture(definition),
);

const surfaceStyle = computed(
  () =>
    ({
      width: "100%",
      height: "100%",
      touchAction: touchActionFor(
        props.gestures.map(({ direction }) => direction),
      ),
    }) as const,
);

const onPointerdown = (event: PointerEvent) =>
  bindings.forEach((binding) => binding.onPointerdown(event));
const onPointermove = (event: PointerEvent) =>
  bindings.forEach((binding) => binding.onPointermove(event));
const onPointerup = (event: PointerEvent) =>
  bindings.forEach((binding) => binding.onPointerup(event));
const onPointercancel = () =>
  bindings.forEach((binding) => binding.onPointercancel());
</script>

<template>
  <component
    :is="as"
    v-bind="$attrs"
    class="nvo-gesture"
    :style="[$attrs.style, surfaceStyle]"
    @pointerdown="onPointerdown"
    @pointermove="onPointermove"
    @pointerup="onPointerup"
    @pointercancel="onPointercancel"
  >
    <slot />
  </component>
</template>
