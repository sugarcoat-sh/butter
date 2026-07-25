<script setup lang="ts">
import { computed } from "vue";
import { useOriginGesture } from "../gesture";
import type { OriginGestureSurfaceProps } from "../types";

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

const surfaceStyle = computed(() => {
  const horizontal = props.gestures.some(
    ({ direction }) => direction === "left" || direction === "right",
  );
  const vertical = props.gestures.some(
    ({ direction }) => direction === "up" || direction === "down",
  );

  return {
    width: "100%",
    height: "100%",
    touchAction:
      horizontal && vertical
        ? "none"
        : horizontal
          ? "pan-y"
          : vertical
            ? "pan-x"
            : "auto",
  } as const;
});

function pointerDown(event: PointerEvent) {
  for (const binding of bindings) binding.onPointerdown(event);
}

function pointerMove(event: PointerEvent) {
  for (const binding of bindings) binding.onPointermove(event);
}

function pointerUp(event: PointerEvent) {
  for (const binding of bindings) binding.onPointerup(event);
}

function pointerCancel() {
  for (const binding of bindings) binding.onPointercancel();
}
</script>

<template>
  <component
    :is="as"
    v-bind="$attrs"
    class="nvo-gesture"
    :style="[$attrs.style, surfaceStyle]"
    @pointerdown="pointerDown"
    @pointermove="pointerMove"
    @pointerup="pointerUp"
    @pointercancel="pointerCancel"
  >
    <slot />
  </component>
</template>
