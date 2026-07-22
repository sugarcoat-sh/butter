<script setup lang="ts">
import {
  onActivated,
  onBeforeMount,
  onBeforeUnmount,
  onDeactivated,
  onMounted,
  onUnmounted,
  ref,
} from "vue";
import { recordCompatibilityEvent } from "../compatibility-lab";

const props = defineProps<{ name: string }>();
const count = ref(0);
const record = (hook: string) =>
  recordCompatibilityEvent(`KeepAlive ${props.name}`, hook);

onBeforeMount(() => record("onBeforeMount"));
onMounted(() => record("onMounted"));
onActivated(() => record("onActivated"));
onDeactivated(() => record("onDeactivated"));
onBeforeUnmount(() => record("onBeforeUnmount"));
onUnmounted(() => record("onUnmounted"));
</script>

<template>
  <article
    class="compat-probe compat-probe--keepalive"
    :data-testid="`keep-alive-${name}`"
  >
    <span class="compat-probe__badge">Kept instance {{ name }}</span>
    <strong>Counter: {{ count }}</strong>
    <p>Increment, switch instances, then return to verify preserved state.</p>
    <button type="button" @click="count += 1">Increment {{ name }}</button>
  </article>
</template>
