<script setup lang="ts">
import {
  OriginGesture,
  forward,
  gesture,
  originView,
  useOrigin,
} from "@sugarcoat.sh/butter";
import HomeContent from "../kit/HomeContent.vue";
import { haptic } from "../kit/nav";
import { DRAWER, openDrawer } from "./choreo";
import DrawerView from "./DrawerView.vue";

const origin = useOrigin();
const drawer = () =>
  originView(DrawerView, undefined, { key: "menu", name: "Drawer" });

/* From the left edge; full progress is the drawer's width, so it stays under the finger. */
const open = gesture.from
  .left("12%")
  .to.right({ distance: ({ bounds }) => bounds.width * DRAWER })
  .navigate(() => forward(drawer()))
  .onCommit(() => haptic())
  .animate(openDrawer);

const tap = () =>
  origin.perform(forward(drawer(), openDrawer)).catch(() => false);
</script>

<template>
  <OriginGesture as="main" class="app" :gesture="open">
    <div class="menu-bar">
      <button
        type="button"
        class="glass-btn menu-btn"
        aria-label="Open menu"
        @click="tap"
      >
        <svg
          width="20"
          height="20"
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          stroke-width="2.2"
          stroke-linecap="round"
        >
          <path d="M4 7h16M4 12h10M4 17h16" />
        </svg>
      </button>
    </div>
    <HomeContent title="Crumb" />
  </OriginGesture>
</template>
