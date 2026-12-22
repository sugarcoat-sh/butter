<script setup lang="ts">
import { forward, originView, useOrigin } from "@sugarcoat.sh/butter";
import { pastries, price } from "../kit/data";
import { zoomFrom, type Box } from "./choreo";
import ZoomDetail from "./ZoomDetail.vue";

const origin = useOrigin();

/** Measure the tapped photo in scene coordinates and grow the detail out of it. */
function open(index: number, event: MouseEvent) {
  const photo = (event.currentTarget as HTMLElement).querySelector(
    ".zoom-card-photo",
  );
  const frame = photo?.closest(".butter-scene");
  if (!photo || !frame) return;
  const p = photo.getBoundingClientRect();
  const f = frame.getBoundingClientRect();
  const box: Box = {
    left: p.left - f.left,
    top: p.top - f.top,
    width: p.width,
  };
  const view = originView(
    ZoomDetail,
    { index, box, frameWidth: f.width },
    { key: `zoom-${pastries[index]!.id}`, name: pastries[index]!.name },
  );
  origin.perform(forward(view, zoomFrom(box, f.width))).catch(() => false);
}
</script>

<template>
  <main class="app">
    <header class="app-title">
      <small>Menu</small>
      <h1>Today's bake</h1>
    </header>
    <div class="zoom-grid">
      <button
        v-for="(item, index) in pastries"
        :key="item.id"
        type="button"
        class="zoom-card"
        @click="open(index, $event)"
      >
        <span class="zoom-card-photo photo" :style="{ '--hue': item.hue }">
          <span class="photo-emoji">{{ item.emoji }}</span>
        </span>
        <strong>{{ item.name }}</strong>
        <small>{{ price(item.price) }}</small>
      </button>
    </div>
  </main>
</template>
