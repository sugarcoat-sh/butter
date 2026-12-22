<script setup lang="ts">
import { ref } from "vue";
import { OriginGesture, back, gesture, useOrigin } from "@sugarcoat.sh/butter";
import { pastries, price } from "../kit/data";
import { haptic } from "../kit/nav";
import { sheetDown } from "./choreo";

const origin = useOrigin();
const list = ref<HTMLElement | null>(null);

/*
 * Drag down to dismiss, admitted only while the list is scrolled to the top.
 * Anywhere else, the same downward drag simply scrolls the list natively.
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
const bag = [
  { item: pastries[0]!, quantity: 2 },
  { item: pastries[1]!, quantity: 1 },
  { item: pastries[3]!, quantity: 1 },
];
const quantities = ref(bag.map((line) => line.quantity));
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
        <div v-for="(line, index) in bag" :key="line.item.id" class="row">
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
              @click="quantities[index] = Math.max(0, quantities[index]! - 1)"
            >
              −
            </button>
            <output>{{ quantities[index] }}</output>
            <button
              type="button"
              aria-label="More"
              @click="quantities[index]!++"
            >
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
        <p class="hint">Scroll back to the top, then drag down to close.</p>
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
            {{ placed ? "Order placed" : "Checkout · $14.50" }}
          </span>
        </button>
      </div>
    </OriginGesture>
  </div>
</template>
