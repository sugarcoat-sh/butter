<script setup lang="ts">
import { OriginScene } from "@sugarcoat-sh/butter";
import DeviceFrame from "./DeviceFrame.vue";
import Scrubber from "./Scrubber.vue";

defineProps<{ scene: OriginScene }>();
defineEmits<{ reset: [] }>();
</script>

<template>
  <div class="simulator">
    <DeviceFrame>
      <OriginScene :scene="scene" />
    </DeviceFrame>
    <Scrubber :scene="scene">
      <button type="button" class="button" @click="$emit('reset')">
        Reset app
      </button>
    </Scrubber>
  </div>
</template>
