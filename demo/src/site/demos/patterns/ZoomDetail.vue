<script setup lang="ts">
import { computed, ref } from "vue";
import {
  back,
  gesture,
  reverseChoreography,
  useOrigin,
  useOriginGesture,
} from "@sugarcoat.sh/butter";
import AddToBag from "../kit/AddToBag.vue";
import { pastryAt, price } from "../kit/data";
import { haptic } from "../kit/nav";
import { zoomFrom, type Box } from "./choreo";

const props = defineProps<{ index: number; box: Box; frameWidth: number }>();
const item = computed(() => pastryAt(props.index));
const origin = useOrigin();

/* Going back shrinks the page into the exact card it came from. */
const shrink = reverseChoreography(zoomFrom(props.box, props.frameWidth));
const page = ref<HTMLElement | null>(null);
const dismiss = useOriginGesture(
  gesture.from
    .scrollEdge(page, "top")
    .to.down({ distance: ({ bounds }) => bounds.height * 0.6 })
    .navigate((context) => (context.canGoBack ? back() : null))
    .onCommit(() => haptic())
    .animate(shrink),
);
const close = () => origin.perform(back(shrink)).catch(() => false);
</script>

<template>
  <article
    :ref="
      (el) => {
        page = el as HTMLElement | null;
        dismiss.ref(el);
      }
    "
    class="zoom-detail"
    :style="dismiss.style"
    v-bind="dismiss.listeners"
    @pointerdown="dismiss.onPointerdown"
    @pointermove="dismiss.onPointermove"
    @pointerup="dismiss.onPointerup"
    @pointercancel="dismiss.onPointercancel"
    @lostpointercapture="dismiss.onLostpointercapture"
  >
    <div class="zoom-photo photo" :style="{ '--hue': item.hue }">
      <span class="photo-emoji">{{ item.emoji }}</span>
    </div>
    <button
      type="button"
      class="glass-btn zoom-close"
      aria-label="Close"
      @click="close"
    >
      <svg
        width="16"
        height="16"
        viewBox="0 0 24 24"
        fill="none"
        stroke="currentColor"
        stroke-width="2.6"
        stroke-linecap="round"
      >
        <path d="m6 6 12 12M18 6 6 18" />
      </svg>
    </button>
    <div class="zoom-body">
      <div class="detail-head">
        <div>
          <h2>{{ item.name }}</h2>
          <small>{{ item.note }}</small>
        </div>
        <span class="detail-price">{{ price(item.price) }}</span>
      </div>
      <p class="detail-story">{{ item.story }}</p>
      <AddToBag :emoji="item.emoji" />
      <p class="hint">Drag down from the top to put it back.</p>
    </div>
  </article>
</template>
