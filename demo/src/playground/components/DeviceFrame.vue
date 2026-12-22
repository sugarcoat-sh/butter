<script setup lang="ts">
/*
 * Purely decorative phone chrome. The device is laid out at its real CSS size
 * rather than scaled with a transform, because a transform would make pointer
 * distances disagree with element sizes and distort gesture progress.
 */
</script>

<template>
  <div class="device">
    <div class="device-screen">
      <slot />
    </div>
    <div class="device-island" aria-hidden="true" />
    <div class="device-home-indicator" aria-hidden="true" />
  </div>
</template>
