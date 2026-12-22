<script setup lang="ts">
import { ref } from "vue";
import { OriginGesture, back, gesture, useOrigin } from "@sugarcoat.sh/butter";
import type { Bag } from "../kit/bag";
import { pastries, price } from "../kit/data";
import { haptic } from "../kit/nav";
import { sheetDown } from "./choreo";

defineProps<{ bag: Bag }>();
const origin = useOrigin();
const list = ref<HTMLElement | null>(null);

/*
 * Drag down to dismiss: by the header at any time, and by the list once it is
 * scrolled to the top. Until then, the same drag scrolls the list natively.
 */
const dismiss = gesture.from
  .scrollEdge(list, "top")
  .to.down({ distance: ({ bounds }) => bounds.height })
  .navigate((context) => (context.canGoBack ? back() : null))
  .onCommit(() => haptic())
  .animate(sheetDown);

const close = () => origin.perform(back(sheetDown)).catch(() => false);

// Checkout confirms in place, then the sheet closes itself.
const placed = ref(false);
function checkout() {
  if (placed.value) return;
  placed.value = true;
  haptic(14);
  setTimeout(close, 900);
}
</script>

<template>
  <div class="pattern-root sheet">
    <button
      type="button"
      class="sheet-backdrop"
      aria-label="Close bag"
      @click="close"
    />
    <OriginGesture class="sheet-card" :gesture="dismiss">
      <div class="sheet-head">
        <span class="sheet-grabber" aria-hidden="true" />
        <div class="sheet-title">
          <h2>Your bag</h2>
          <button type="button" class="sheet-done" @click="close">Done</button>
        </div>
      </div>
      <div ref="list" class="sheet-list">
        <div v-for="line in bag.lines" :key="line.item.id" class="row">
          <span class="photo" :style="{ '--hue': line.item.hue }">
            <span class="photo-emoji">{{ line.item.emoji }}</span>
          </span>
          <span class="row-text">
            <strong>{{ line.item.name }}</strong>
            <small>{{ price(line.item.price) }} each</small>
          </span>
          <span class="stepper stepper--small">
            <button
              type="button"
              aria-label="Fewer"
              @click="line.quantity = Math.max(0, line.quantity - 1)"
            >
              −
            </button>
            <output>{{ line.quantity }}</output>
            <button type="button" aria-label="More" @click="line.quantity++">
              +
            </button>
          </span>
        </div>
        <div class="app-label">Add something sweet</div>
        <div v-for="item in pastries.slice(4)" :key="item.id" class="row">
          <span class="photo" :style="{ '--hue': item.hue }">
            <span class="photo-emoji">{{ item.emoji }}</span>
          </span>
          <span class="row-text">
            <strong>{{ item.name }}</strong>
            <small>{{ item.note }}</small>
          </span>
          <span class="row-price">{{ price(item.price) }}</span>
        </div>
        <p class="hint">
          Drag the header down to close, or the list from its top.
        </p>
      </div>
      <div class="sheet-foot">
        <button
          type="button"
          class="cta cta--accent add"
          :class="{ 'is-added': placed }"
          @click="checkout"
        >
          <span :key="String(placed)" class="add-label">
            <svg
              v-if="placed"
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
            {{ placed ? "Order placed" : `Checkout · ${price(bag.total)}` }}
          </span>
        </button>
      </div>
    </OriginGesture>
  </div>
</template>
