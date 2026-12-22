<script setup lang="ts">
import { ref } from "vue";
import { pastries, price } from "./data";

defineProps<{ title?: string }>();
const emit = defineEmits<{ open: [index: number] }>();

const filters = ["All", "Viennoiserie", "Cakes", "Bread", "Cookies", "Tarts"];
// Local state: survives while this screen is retained in history.
const filter = ref("All");
</script>

<template>
  <header class="app-title">
    <small>Friday, 7:30</small>
    <h1>{{ title ?? "Crumb" }}</h1>
  </header>
  <div class="app-search" aria-hidden="true">
    <svg
      width="16"
      height="16"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      stroke-width="2.4"
      stroke-linecap="round"
    >
      <circle cx="11" cy="11" r="7" />
      <path d="m20 20-3.5-3.5" />
    </svg>
    Search the bakery
  </div>
  <div class="chips" data-origin-gesture="ignore">
    <button
      v-for="name in filters"
      :key="name"
      type="button"
      class="chip"
      :class="{ 'is-on': filter === name }"
      @click="filter = name"
    >
      {{ name }}
    </button>
  </div>
  <button type="button" class="feature" @click="emit('open', 0)">
    <span class="feature-badge">Out of the oven</span>
    <span class="photo" :style="{ '--hue': pastries[0]!.hue }">
      <span class="photo-emoji">{{ pastries[0]!.emoji }}</span>
    </span>
    <span class="feature-meta">
      <span>
        <strong>{{ pastries[0]!.name }}</strong>
        <small>{{ pastries[0]!.note }}</small>
      </span>
      <span class="row-price">{{ price(pastries[0]!.price) }}</span>
    </span>
  </button>
  <div class="app-label">Fresh this morning <span>See all</span></div>
  <div class="rows">
    <button
      v-for="(item, index) in pastries.slice(1)"
      :key="item.id"
      type="button"
      class="row"
      @click="emit('open', index + 1)"
    >
      <span class="photo" :style="{ '--hue': item.hue }">
        <span class="photo-emoji">{{ item.emoji }}</span>
      </span>
      <span class="row-text">
        <strong>{{ item.name }}</strong>
        <small>{{ item.note }}</small>
      </span>
      <span class="row-price">{{ price(item.price) }}</span>
    </button>
  </div>
</template>
