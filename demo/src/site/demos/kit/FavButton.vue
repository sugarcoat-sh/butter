<script setup lang="ts">
import { ref } from "vue";
import { haptic } from "./nav";

// Local state: still set when you come back, because the screen never unmounted.
const on = ref(false);
const bursts = ref(0);

function toggle() {
  on.value = !on.value;
  if (on.value) bursts.value++;
  haptic(on.value ? 10 : 5);
}
</script>

<template>
  <button
    type="button"
    class="glass-btn fav"
    :class="{ 'is-on': on }"
    :aria-pressed="on"
    :aria-label="on ? 'Saved' : 'Save'"
    @click="toggle"
  >
    <svg
      :key="bursts"
      width="18"
      height="18"
      viewBox="0 0 24 24"
      stroke-width="2.2"
      stroke-linejoin="round"
    >
      <path
        d="M12 20s-7-4.4-7-10a4 4 0 0 1 7-2.6A4 4 0 0 1 19 10c0 5.6-7 10-7 10Z"
      />
    </svg>
    <span v-if="on" :key="`b${bursts}`" class="fav-burst" aria-hidden="true">
      <i v-for="n in 6" :key="n" :style="{ '--a': `${n * 60}deg` }" />
    </span>
  </button>
</template>
