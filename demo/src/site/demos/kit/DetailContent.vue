<script setup lang="ts">
import { computed, ref } from "vue";
import AddToBag from "./AddToBag.vue";
import { pastryAt, price } from "./data";
import FavButton from "./FavButton.vue";

const props = defineProps<{ index: number; canGoBack?: boolean }>();
const emit = defineEmits<{ open: [index: number]; back: [] }>();

const item = computed(() => pastryAt(props.index));
const related = computed(() => [1, 2, 3, 4].map((n) => props.index + n));
// Local state: the quantity survives while this screen is retained.
const quantity = ref(1);
</script>

<template>
  <div class="detail-bar">
    <button
      v-if="canGoBack"
      type="button"
      class="glass-btn"
      aria-label="Back"
      @click="emit('back')"
    >
      <svg
        width="18"
        height="18"
        viewBox="0 0 24 24"
        fill="none"
        stroke="currentColor"
        stroke-width="2.6"
        stroke-linecap="round"
        stroke-linejoin="round"
      >
        <path d="m15 5-7 7 7 7" />
      </svg>
    </button>
    <span v-else />
    <FavButton />
  </div>
  <div class="photo detail-photo" :style="{ '--hue': item.hue }">
    <span class="photo-emoji">{{ item.emoji }}</span>
  </div>
  <div class="detail-body">
    <div class="detail-head">
      <div>
        <h2>{{ item.name }}</h2>
        <small>{{ item.note }}</small>
      </div>
      <span class="detail-price">{{ price(item.price * quantity) }}</span>
    </div>
    <p class="detail-story">{{ item.story }}</p>
    <div class="detail-actions">
      <div class="stepper">
        <button
          type="button"
          aria-label="Fewer"
          @click="quantity = Math.max(1, quantity - 1)"
        >
          −
        </button>
        <output>{{ quantity }}</output>
        <button type="button" aria-label="More" @click="quantity++">+</button>
      </div>
      <AddToBag :emoji="item.emoji" :quantity="quantity" />
    </div>
  </div>
  <div class="app-label">You might also like</div>
  <div class="related" data-origin-gesture="ignore">
    <button
      v-for="n in related"
      :key="n"
      type="button"
      @click="emit('open', n)"
    >
      <span class="photo" :style="{ '--hue': pastryAt(n).hue }">
        <span class="photo-emoji">{{ pastryAt(n).emoji }}</span>
      </span>
      <span>{{ pastryAt(n).name }}</span>
    </button>
  </div>
  <slot />
</template>
