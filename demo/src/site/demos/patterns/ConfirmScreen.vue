<script setup lang="ts">
import { OriginGestureSurface } from "@sugarcoat.sh/butter";
import { price } from "../kit/data";
import { useStackNav } from "../kit/nav";
import { bag } from "./checkout";

const { gestures, pop } = useStackNav();
</script>

<template>
  <OriginGestureSurface as="main" class="app confirm" :gestures="gestures">
    <div class="confirm-check">
      <svg viewBox="0 0 52 52">
        <circle cx="26" cy="26" r="24" />
        <path d="m15 27 7 7 15-16" />
      </svg>
    </div>
    <h1>Paid {{ price(bag.total) }}</h1>
    <p>Order NVO-2048 · ready at 8:15</p>
    <button type="button" class="cta" @click="pop()">Back</button>
    <p class="hint">
      Back goes straight to your bag. Payment was <em>replaced</em>, not
      stacked.
    </p>
  </OriginGestureSurface>
</template>
