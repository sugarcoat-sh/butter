<script setup lang="ts">
import { computed } from "vue";
import type { GestureRegion } from "../playground/config";
import { config } from "../playground/store";
import ChoiceField from "./fields/ChoiceField.vue";
import RangeField from "./fields/RangeField.vue";
import ToggleField from "./fields/ToggleField.vue";

const props = defineProps<{ kind: "forward" | "back"; label: string }>();

const gesture = computed(() => config.gestures[props.kind]);

const regions: { value: GestureRegion; label: string }[] = [
  { value: "anywhere", label: "Anywhere" },
  { value: "left", label: "Left" },
  { value: "right", label: "Right" },
  { value: "top", label: "Top" },
  { value: "bottom", label: "Bottom" },
];
</script>

<template>
  <ToggleField v-model="gesture.enabled" :label="label" />
  <template v-if="gesture.enabled">
    <ChoiceField
      v-model="gesture.from"
      label="Starts from"
      :options="regions"
    />
    <RangeField
      v-if="gesture.from !== 'anywhere'"
      v-model="gesture.edgeSize"
      label="Edge size"
      :min="8"
      :max="160"
      :step="4"
      unit="px"
    />
  </template>
</template>
