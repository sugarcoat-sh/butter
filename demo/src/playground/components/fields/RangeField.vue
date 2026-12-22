<script setup lang="ts">
const value = defineModel<number>({ required: true });

withDefaults(
  defineProps<{
    label: string;
    min: number;
    max: number;
    step?: number;
    unit?: string;
    disabled?: boolean;
  }>(),
  { step: 0.01, unit: "", disabled: false },
);
</script>

<template>
  <label class="field field--range" :class="{ 'is-disabled': disabled }">
    <span class="field-label">
      {{ label }}
      <output>{{ value }}{{ unit }}</output>
    </span>
    <input
      v-model.number="value"
      type="range"
      :min="min"
      :max="max"
      :step="step"
      :disabled="disabled"
    />
  </label>
</template>
