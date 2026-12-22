<script setup lang="ts">
import { ref } from "vue";
import { OriginGesture, back, gesture, useOrigin } from "@sugarcoat.sh/butter";
import { haptic } from "../kit/nav";
import { DRAWER, closeDrawer } from "./choreo";

const origin = useOrigin();
const close = () => origin.perform(back(closeDrawer)).catch(() => false);

const swipeClosed = gesture.to
  .left({ distance: ({ bounds }) => bounds.width * DRAWER })
  .navigate((context) => (context.canGoBack ? back() : null))
  .onCommit(() => haptic())
  .animate(closeDrawer);

const items = [
  { label: "Home", icon: "M4 11 12 4l8 7v9H4z" },
  { label: "Orders", icon: "M6 4h12v16l-3-2-3 2-3-2-3 2z" },
  {
    label: "Favourites",
    icon: "M12 20s-7-4.4-7-10a4 4 0 0 1 7-2.6A4 4 0 0 1 19 10c0 5.6-7 10-7 10Z",
  },
  {
    label: "Rewards",
    icon: "M12 3l2.6 5.6 6 .7-4.5 4.1 1.2 6L12 16.5 6.7 19.4l1.2-6L3.4 9.3l6-.7z",
  },
  {
    label: "Settings",
    icon: "M12 9a3 3 0 1 0 0 6 3 3 0 0 0 0-6Zm8 3-2-1 .2-2.3-2.2-1L15 5h-2.4l-1 2-2.4-.6L8 8.7 6 9.8 6.3 12 4 13l1 2.2 2.2.3L8 17.8l2.3-.4 1.3 2h2.6l1-2 2.3.6 1-2.2 2.3-.8z",
  },
];
const selected = ref("Home");
</script>

<template>
  <OriginGesture class="pattern-root drawer" :gesture="swipeClosed">
    <nav class="drawer-panel" :style="{ width: `${DRAWER * 100}%` }">
      <div class="drawer-profile">
        <span class="drawer-avatar">B</span>
        <div>
          <strong>Good morning</strong>
          <small>Butter Club · Gold</small>
        </div>
      </div>
      <ul class="drawer-items">
        <li v-for="item in items" :key="item.label">
          <button
            type="button"
            :class="{ 'is-on': selected === item.label }"
            @click="selected = item.label"
          >
            <svg
              width="20"
              height="20"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              stroke-width="1.8"
              stroke-linejoin="round"
            >
              <path :d="item.icon" />
            </svg>
            {{ item.label }}
          </button>
        </li>
      </ul>
      <div class="drawer-card">
        <small>Butter points</small>
        <strong>1,240</strong>
        <span>Two more croissants to a free canelé.</span>
      </div>
    </nav>
    <button
      type="button"
      class="drawer-scrim"
      aria-label="Close menu"
      @click="close"
    />
  </OriginGesture>
</template>
