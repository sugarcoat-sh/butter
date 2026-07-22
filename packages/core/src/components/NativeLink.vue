<script setup lang="ts">
import { computed, useAttrs, type PropType } from "vue";
import type { RouteLocationRaw } from "vue-router";
import type { NativePresentationName } from "../types";
import { useNativeRouter } from "./lifecycle";

defineOptions({ name: "NativeLink", inheritAttrs: false });

const props = defineProps({
  to: {
    type: [String, Object] as PropType<RouteLocationRaw>,
    required: true,
  },
  replace: Boolean,
  presentation: String as PropType<NativePresentationName>,
});
const attrs = useAttrs();
const passthroughAttrs = computed(() => {
  const result = { ...attrs };
  delete result.onClick;
  return result;
});
const runtime = useNativeRouter();
const href = computed(() => runtime.router.resolve(props.to).href);

function activate(event: MouseEvent) {
  if (
    event.defaultPrevented ||
    event.button !== 0 ||
    event.metaKey ||
    event.ctrlKey ||
    event.shiftKey ||
    event.altKey
  )
    return;
  event.preventDefault();
  void (props.replace
    ? runtime.replace(props.to, { presentation: props.presentation })
    : runtime.push(props.to, { presentation: props.presentation }));
}
</script>

<template>
  <a v-bind="passthroughAttrs" :href="href" @click="activate"><slot /></a>
</template>
