<script setup lang="ts">
import {
  onBeforeMount,
  onBeforeUnmount,
  onBeforeUpdate,
  onMounted,
  onUnmounted,
  onUpdated,
  ref,
} from "vue";
import { useRoute } from "vue-router";
import { recordCompatibilityEvent } from "../compatibility-lab";

const props = defineProps<{
  instanceName: string;
  revision: number;
}>();
const route = useRoute();
const localCount = ref(0);
const record = (hook: string) =>
  recordCompatibilityEvent(props.instanceName, hook, route.fullPath);

onBeforeMount(() => record("onBeforeMount"));
onMounted(() => record("onMounted"));
onBeforeUpdate(() => record("onBeforeUpdate"));
onUpdated(() => record("onUpdated"));
onBeforeUnmount(() => record("onBeforeUnmount"));
onUnmounted(() => record("onUnmounted"));
</script>

<template>
  <article class="compat-probe" data-testid="composition-lifecycle-probe">
    <span class="compat-probe__badge">Composition API</span>
    <strong>{{ instanceName }}</strong>
    <p><code>useRoute()</code>: {{ route.fullPath }}</p>
    <p>Revision {{ revision }} · local count {{ localCount }}</p>
    <button type="button" @click="localCount += 1">
      Increment local state
    </button>
  </article>
</template>
