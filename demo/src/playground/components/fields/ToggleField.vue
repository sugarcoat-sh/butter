<script setup lang="ts">
const value = defineModel<boolean>({ required: true });

defineProps<{ label: string }>();
</script>

<template>
  <label class="field field--toggle">
    <span class="field-label">{{ label }}</span>
    <input v-model="value" type="checkbox" role="switch" />
  </label>
</template>
