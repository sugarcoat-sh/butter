<script setup lang="ts">
import {
  OriginGesture,
  forward,
  gesture,
  originView,
  useOrigin,
} from "@sugarcoat.sh/butter";
import { createBag } from "../kit/bag";
import { price } from "../kit/data";
import HomeContent from "../kit/HomeContent.vue";
import { haptic } from "../kit/nav";
import { sheetUp } from "./choreo";
import SheetView from "./SheetView.vue";

const origin = useOrigin();
// The page owns the bag, so its bar follows changes made in the sheet.
const bag = createBag();
const sheet = () =>
  originView(SheetView, { bag }, { key: "bag", name: "Bag sheet" });

/* Drag the bag bar up. Full progress is the height of the whole screen. */
const openSheet = gesture.to
  .up({
    distance: ({ host }) => host.closest(".butter-node")?.clientHeight ?? 700,
  })
  .navigate(() => forward(sheet()))
  .onCommit(() => haptic())
  .animate(sheetUp);

const open = () => origin.perform(forward(sheet(), sheetUp)).catch(() => false);
</script>

<template>
  <div class="pattern-root">
    <main class="app">
      <HomeContent title="Crumb" />
    </main>
    <OriginGesture
      as="button"
      type="button"
      class="bag-bar"
      :gesture="openSheet"
      @click="open"
    >
      <span class="bag-grip" aria-hidden="true" />
      <span class="bag-count">{{ bag.count }}</span>
      <span class="bag-label">View bag</span>
      <span class="bag-total">{{ price(bag.total) }}</span>
    </OriginGesture>
  </div>
</template>
