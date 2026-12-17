<script setup lang="ts">
defineProps<{ title: string; hint?: string }>();
</script>

<template>
  <section class="field-group">
    <h2>{{ title }}</h2>
    <p v-if="hint" class="field-hint">{{ hint }}</p>
    <slot />
  </section>
</template>
