<script setup lang="ts" generic="T extends string">
const value = defineModel<T>({ required: true });

defineProps<{
  label: string;
  options: readonly { value: T; label: string }[];
}>();
</script>

<template>
  <div class="field" role="radiogroup" :aria-label="label">
    <span class="field-label">{{ label }}</span>
    <div class="segmented">
      <button
        v-for="option in options"
        :key="option.value"
        type="button"
        role="radio"
        :aria-checked="value === option.value"
        :class="{ 'is-selected': value === option.value }"
        @click="value = option.value"
      >
        {{ option.label }}
      </button>
    </div>
  </div>
</template>
