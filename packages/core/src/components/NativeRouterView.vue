<script setup lang="ts">
import { computed, useSlots } from "vue";
import { RouterView } from "vue-router";
import type {
  NativeRouterRuntime,
  NativeViewEntry,
  NativeViewRole,
} from "../types";
import { useNativeRouter } from "./lifecycle";
import NativeRouteScope from "./NativeRouteScope.vue";

defineOptions({ name: "NativeRouterView" });

const runtime = useNativeRouter();
const slots = useSlots();
const mountedEntries = computed(() =>
  runtime.entries.value.filter((entry) => entry.mounted),
);
const transaction = computed(() => runtime.transaction.value);

function roleFor(entry: NativeViewEntry) {
  return interactiveRole(entry, runtime);
}

function isUnderlay(
  entry: NativeViewEntry,
  nativeRuntime: NativeRouterRuntime,
) {
  let presentedEntry = nativeRuntime.entries.value.find(
    (candidate) => candidate.key === nativeRuntime.activeKey.value,
  );
  const seen = new Set<string>();
  while (
    presentedEntry?.presentation === "sheet" &&
    presentedEntry.underlayKey &&
    !seen.has(presentedEntry.underlayKey)
  ) {
    if (presentedEntry.underlayKey === entry.key) return true;
    seen.add(presentedEntry.underlayKey);
    presentedEntry = nativeRuntime.entries.value.find(
      (candidate) => candidate.key === presentedEntry?.underlayKey,
    );
  }
  return false;
}

function layerStyleFor(entry: NativeViewEntry) {
  const currentTransaction = transaction.value;
  if (!currentTransaction) return undefined;
  const role = roleFor(entry);
  if (role !== "from" && role !== "to") return undefined;
  return runtime
    .presentationFor(currentTransaction.presentation)
    ?.layerStyle?.({
      progress: currentTransaction.progress,
      role,
      direction: currentTransaction.direction,
      sourceRect: currentTransaction.sourceRect,
    });
}

function interactiveRole(
  entry: NativeViewEntry,
  nativeRuntime: NativeRouterRuntime,
): NativeViewRole {
  const currentTransaction = nativeRuntime.transaction.value;
  if (!currentTransaction) {
    if (isUnderlay(entry, nativeRuntime)) return "underlay";
    return entry.key === nativeRuntime.activeKey.value ? "active" : "inactive";
  }
  if (entry.key === currentTransaction.fromKey) return "from";
  if (entry.key === currentTransaction.toKey) return "to";
  return "inactive";
}
</script>

<template>
  <div
    :class="['nvr-router-view', transaction && 'nvr-router-view--interactive']"
    :style="
      transaction
        ? { '--native-progress': String(transaction.progress) }
        : undefined
    "
    :data-native-presentation="transaction?.presentation"
    :data-native-direction="transaction?.direction"
    :data-native-transaction="transaction?.id"
    :data-native-velocity="
      transaction ? String(transaction.velocity) : undefined
    "
  >
    <section
      v-for="entry in mountedEntries"
      :key="entry.key"
      :class="['nvr-view', `nvr-view--${roleFor(entry)}`]"
      :style="layerStyleFor(entry)"
      :data-native-role="roleFor(entry)"
      :data-native-route="entry.route.fullPath"
      :data-native-view-presentation="entry.presentation"
      :data-native-presentation="transaction?.presentation"
      :data-native-direction="transaction?.direction"
      :inert="
        roleFor(entry) === 'inactive' || roleFor(entry) === 'underlay'
          ? true
          : undefined
      "
      :aria-hidden="
        roleFor(entry) === 'inactive' || roleFor(entry) === 'underlay'
          ? 'true'
          : undefined
      "
    >
      <RouterView v-slot="{ Component, route }" :route="entry.route">
        <NativeRouteScope :route="route" :entry-key="entry.key">
          <slot
            v-if="slots.default"
            :Component="Component"
            :route="route"
            :entry="entry"
          />
          <component v-else-if="Component" :is="Component" />
        </NativeRouteScope>
      </RouterView>
    </section>
  </div>
</template>
