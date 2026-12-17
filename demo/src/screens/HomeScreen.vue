<script setup lang="ts">
import { OriginGestureSurface } from "@sugarcoat-sh/butter";
import { useScreenNavigation } from "../playground/navigation";
import { items } from "./data";
import { detailView } from "./views";

const { gestures, push } = useScreenNavigation(() => detailView(0, 1));
</script>

<template>
  <OriginGestureSurface as="main" class="screen" :gestures="gestures">
    <header class="screen-header">
      <h1>Pâtisserie</h1>
      <p>Tap a row or drag to navigate.</p>
    </header>
    <ul class="item-list">
      <li v-for="(item, index) in items" :key="item.title">
        <button
          type="button"
          class="item-row"
          @click="push(detailView(index, 1))"
        >
          <span class="item-swatch" :style="{ '--hue': item.hue }" />
          <span class="item-text">
            <strong>{{ item.title }}</strong>
            <small>{{ item.subtitle }}</small>
          </span>
          <span class="item-chevron" aria-hidden="true">›</span>
        </button>
      </li>
    </ul>
  </OriginGestureSurface>
</template>
