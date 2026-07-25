<script setup lang="ts">
import {
  OriginGesture,
  above,
  back,
  gesture,
  originView,
  useOrigin,
  type OriginContext,
} from "@native-vue-router/core-v2";
import InstanceCard from "../components/InstanceCard.vue";
import { demoPhotos, type DemoPhoto } from "../gallery-data";
import { useDemoInstance } from "../lab-state";
import { focusPortal, unfocusPortal } from "../motions";
import PhotoDetailView from "./PhotoDetailView.vue";

const origin = useOrigin();
const identity = useDemoInstance("Gallery");

const photoAction = (photo: DemoPhoto, index: number) =>
  above(
    originView(
      PhotoDetailView,
      { photo, index },
      { key: `photo-${photo.id}`, name: photo.title },
    ),
    focusPortal,
  );

const goBack = (context: OriginContext) =>
  context.canGoBack ? back(unfocusPortal) : null;

const backGesture = gesture.from
  .left("clamp(24px, 8%, 64px)")
  .to.right()
  .navigate((context) => (context.canGoBack ? back() : null))
  .animate(unfocusPortal);

function backWithButton() {
  const action = goBack(origin.context.value);
  if (action) void origin.perform(action);
}
</script>

<template>
  <OriginGesture class="lab-page gallery-view" :gesture="backGesture">
    <header class="section-header">
      <div>
        <button
          class="view-back"
          type="button"
          data-origin-gesture="ignore"
          @click="backWithButton"
        >
          ← Labs
        </button>
        <div class="eyebrow">Lab 03 · Focus gallery</div>
        <h1>Events can originate motion without being gestures.</h1>
        <p>
          Select a card to run the same scene primitive programmatically. Once
          inside, the destination declares its own traversal gestures.
        </p>
      </div>
      <InstanceCard
        label="Gallery instance"
        :instance="identity.instance"
        :status="identity.status.value"
      />
    </header>

    <div class="photo-grid">
      <button
        v-for="(photo, index) in demoPhotos"
        :key="photo.id"
        type="button"
        data-origin-gesture="ignore"
        class="photo-card"
        :style="{ background: photo.gradient }"
        @click="origin.perform(photoAction(photo, index))"
      >
        <span>{{ String(index + 1).padStart(2, "0") }}</span>
        <strong>{{ photo.title }}</strong>
        <small>{{ photo.location }}</small>
      </button>
    </div>
    <div class="edge-marker edge-marker--left">back edge</div>
  </OriginGesture>
</template>
