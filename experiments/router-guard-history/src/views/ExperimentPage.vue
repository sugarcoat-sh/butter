<script setup lang="ts">
defineProps<{
  title: string;
  color: string;
}>();
</script>

<template>
  <article class="route-page" :style="{ '--route-color': color }">
    <span>Rendered route component</span>
    <strong>{{ title }}</strong>
  </article>
</template>
