<script setup lang="ts">
import { computed, onBeforeUnmount, ref } from "vue";
import { haptic } from "./nav";

const props = withDefaults(
  defineProps<{ emoji: string; quantity?: number }>(),
  {
    quantity: 1,
  },
);

// Local state: the count survives while this screen is retained.
const inBag = ref(0);
const added = ref(false);
const pops = ref<number[]>([]);
let id = 0;
let timer: ReturnType<typeof setTimeout> | undefined;

function add() {
  inBag.value += props.quantity;
  added.value = true;
  const pop = id++;
  pops.value = [...pops.value, pop];
  setTimeout(() => (pops.value = pops.value.filter((p) => p !== pop)), 900);
  haptic(12);
  clearTimeout(timer);
  timer = setTimeout(() => (added.value = false), 1300);
}
onBeforeUnmount(() => clearTimeout(timer));

const label = computed(() =>
  added.value
    ? "Added"
    : inBag.value
      ? `Add more · ${inBag.value} in bag`
      : "Add to bag",
);
</script>

<template>
  <button
    type="button"
    class="cta add"
    :class="{ 'is-added': added }"
    @click="add"
  >
    <span :key="label" class="add-label">
      <svg
        v-if="added"
        width="16"
        height="16"
        viewBox="0 0 24 24"
        fill="none"
        stroke="currentColor"
        stroke-width="3"
        stroke-linecap="round"
        stroke-linejoin="round"
      >
        <path d="m5 12.5 4.5 4.5L19 7.5" />
      </svg>
      {{ label }}
    </span>
    <span v-for="pop in pops" :key="pop" class="add-pop" aria-hidden="true">{{
      emoji
    }}</span>
  </button>
</template>
