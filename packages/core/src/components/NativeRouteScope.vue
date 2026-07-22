<script setup lang="ts">
import { computed, provide, shallowReactive, watch, type PropType } from "vue";
import {
  routeLocationKey,
  type RouteLocationNormalizedLoaded,
} from "vue-router";
import type { NativeViewLifecycle, NativeViewRole } from "../types";
import { nativeViewLifecycleKey, useNativeRouter } from "./lifecycle";

const props = defineProps({
  route: {
    type: Object as PropType<RouteLocationNormalizedLoaded>,
    required: true,
  },
  entryKey: { type: String, required: true },
});

const runtime = useNativeRouter();
const scopedRoute = shallowReactive({
  ...props.route,
}) as RouteLocationNormalizedLoaded;

watch(
  () => props.route,
  (route) => Object.assign(scopedRoute, route),
  { immediate: true },
);
provide(routeLocationKey, scopedRoute);

const entry = computed(() =>
  runtime.entries.value.find((candidate) => candidate.key === props.entryKey),
);
const role = computed<NativeViewRole>(() => {
  const transaction = runtime.transaction.value;
  if (!entry.value) return "inactive";
  if (!transaction)
    return entry.value.key === runtime.activeKey.value ? "active" : "inactive";
  if (entry.value.key === transaction.fromKey) return "from";
  if (entry.value.key === transaction.toKey) return "to";
  return "inactive";
});

provide<NativeViewLifecycle>(nativeViewLifecycleKey, {
  key: props.entryKey,
  route: computed(() => entry.value?.route ?? props.route),
  status: computed(() => entry.value?.status ?? "evicted"),
  role,
  isActive: computed(() => runtime.activeKey.value === props.entryKey),
  isVisible: computed(() => role.value !== "inactive"),
  isPreview: computed(
    () => runtime.transaction.value?.toKey === props.entryKey,
  ),
  isCached: computed(() =>
    Boolean(entry.value?.mounted && role.value === "inactive"),
  ),
  evictionReason: computed(() => entry.value?.evictionReason),
});
</script>

<template>
  <slot />
</template>
