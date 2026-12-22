<script setup lang="ts">
import { computed, onMounted, ref } from "vue";
import { OriginGestureSurface, replace, useOrigin } from "@sugarcoat.sh/butter";
import { sleep } from "../../lib/inView";
import { price } from "../kit/data";
import { haptic, useStackNav } from "../kit/nav";
import { confirmPayment } from "./choreo";
import { bag, confirmView } from "./checkout";

const { gestures, pop, canGoBack } = useStackNav();
const origin = useOrigin();

const KNOB = 52;
const COMMIT = 0.92;
const track = ref<HTMLElement | null>(null);
const travel = ref(240);
onMounted(() => {
  if (track.value) travel.value = track.value.clientWidth - KNOB - 8;
});

/*
 * Slide to pay is an ordinary control, not a navigation gesture: paying is a
 * commitment, so nothing moves until the finger lifts at the end. Letting go
 * early springs the knob home. Only then does the screen perform a replace().
 */
const knobX = ref(0);
const dragging = ref(false);
const paying = ref(false);
let start = { pointer: 0, knob: 0 };

function down(event: PointerEvent) {
  if (paying.value || !event.isPrimary) return;
  (event.currentTarget as HTMLElement).setPointerCapture(event.pointerId);
  dragging.value = true;
  start = { pointer: event.clientX, knob: knobX.value };
}

function move(event: PointerEvent) {
  if (!dragging.value) return;
  const x = start.knob + event.clientX - start.pointer;
  knobX.value = Math.min(travel.value, Math.max(0, x));
}

function up() {
  if (!dragging.value) return;
  dragging.value = false;
  if (knobX.value >= travel.value * COMMIT) void pay();
  else knobX.value = 0;
}

function cancel() {
  dragging.value = false;
  if (!paying.value) knobX.value = 0;
}

async function pay() {
  paying.value = true;
  knobX.value = travel.value;
  haptic(14);
  await sleep(700);
  const done = await origin
    .perform(replace(confirmView(), confirmPayment))
    .catch(() => false);
  if (!done) {
    paying.value = false;
    knobX.value = 0;
  }
}

const progress = computed(() => knobX.value / travel.value);
</script>

<template>
  <OriginGestureSurface as="main" class="app" :gestures="gestures">
    <div class="pay-nav">
      <button v-if="canGoBack" type="button" class="nav-link" @click="pop()">
        ‹ Bag
      </button>
    </div>
    <header class="app-title">
      <small>Checkout</small>
      <h1>Payment</h1>
    </header>
    <div class="pay-card">
      <span class="pay-card-chip" />
      <span class="pay-card-brand">Crumb Card</span>
      <span class="pay-card-number">•••• •••• •••• 2048</span>
      <span class="pay-card-name">B. Utter</span>
    </div>
    <dl class="summary">
      <div>
        <dt>Pickup</dt>
        <dd>Rue du Beurre, 8:15</dd>
      </div>
      <div class="is-total">
        <dt>Total</dt>
        <dd>{{ price(bag.total) }}</dd>
      </div>
    </dl>
    <!-- Keep the screen's swipe-back gesture off the slider. -->
    <div
      class="pay-track"
      data-origin-gesture="ignore"
      @pointerdown="down"
      @pointermove="move"
      @pointerup="up"
      @pointercancel="cancel"
      @lostpointercapture="up"
    >
      <div
        ref="track"
        class="pay-track-inner"
        :class="{ 'is-paying': paying, 'is-dragging': dragging }"
        :style="{ '--fill': `${knobX + KNOB / 2 + 4}px` }"
      >
        <span v-if="paying" class="pay-track-label is-done">Processing…</span>
        <span
          v-else
          class="pay-track-label"
          :style="{ opacity: 1 - progress * 1.4 }"
        >
          Slide to pay {{ price(bag.total) }}
        </span>
        <button
          type="button"
          class="pay-knob"
          :class="{ 'is-dragging': dragging }"
          :style="{ transform: `translate3d(${knobX}px, 0, 0)` }"
          :aria-label="`Pay ${price(bag.total)}`"
          :disabled="paying"
          @keydown.enter.prevent="pay"
          @keydown.space.prevent="pay"
        >
          <span v-if="paying" class="pay-spinner" aria-hidden="true" />
          <svg
            v-else
            width="20"
            height="20"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            stroke-width="2.6"
            stroke-linecap="round"
            stroke-linejoin="round"
          >
            <path d="m9 5 7 7-7 7" />
          </svg>
        </button>
      </div>
    </div>
  </OriginGestureSurface>
</template>
