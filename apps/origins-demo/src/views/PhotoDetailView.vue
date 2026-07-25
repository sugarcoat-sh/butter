<script setup lang="ts">
import { computed, getCurrentInstance, ref, type Component } from "vue";
import {
  above,
  back,
  gesture,
  OriginGestureSurface,
  originView,
  slideRight,
  useOrigin,
  type OriginContext,
} from "@native-vue-router/core-v2";
import InstanceCard from "../components/InstanceCard.vue";
import { demoPhotos, type DemoPhoto } from "../gallery-data";
import { useDemoInstance } from "../lab-state";
import { arcSlide, coverDown } from "../motions";

const props = defineProps<{ photo: DemoPhoto; index: number }>();

const origin = useOrigin();
const identity = useDemoInstance(`Photo ${props.index + 1}`);
const liked = ref(false);
const ownComponent = getCurrentInstance()?.type as Component;
const nextPhoto = computed(
  () => demoPhotos[(props.index + 1) % demoPhotos.length]!,
);

/*
 * The target uses the same SFC definition with different props. It is still a
 * fresh scene node and Vue instance, which makes recipe identity visible.
 */
const nextPhotoView = () =>
  originView(
    ownComponent,
    {
      photo: nextPhoto.value,
      index: (props.index + 1) % demoPhotos.length,
    },
    { key: `photo-${nextPhoto.value.id}`, name: nextPhoto.value.title },
  );
const goNext = () => above(nextPhotoView(), arcSlide);

const goBack = (context: OriginContext, vertical = false) =>
  context.canGoBack ? back(vertical ? coverDown : slideRight) : null;

const nextGesture = gesture.to
  .left()
  .navigate(() => above(nextPhotoView()))
  .animate(arcSlide);
const dismissGesture = gesture.to
  .down()
  .navigate((context) => (context.canGoBack ? back() : null))
  .animate(coverDown);
const edgeBackGesture = gesture.from
  .left("clamp(24px, 8%, 64px)")
  .to.right()
  .navigate((context) => (context.canGoBack ? back() : null))
  .animate(slideRight);
const gestures = [nextGesture, dismissGesture, edgeBackGesture] as const;

function close() {
  const action = goBack(origin.context.value, true);
  if (action) void origin.perform(action);
}
</script>

<template>
  <OriginGestureSurface
    as="article"
    class="photo-detail"
    :style="{ background: photo.gradient }"
    :gestures="gestures"
  >
    <div class="photo-vignette" />
    <header class="photo-toolbar">
      <button type="button" data-origin-gesture="ignore" @click="close">
        ↓ Close
      </button>
      <button
        type="button"
        data-origin-gesture="ignore"
        :aria-pressed="liked"
        @click="liked = !liked"
      >
        {{ liked ? "♥ Liked" : "♡ Like" }}
      </button>
    </header>

    <main class="photo-copy">
      <div class="eyebrow">{{ photo.location }}</div>
      <h1>{{ photo.title }}</h1>
      <p>{{ photo.description }}</p>
      <InstanceCard
        label="Photo instance"
        :instance="identity.instance"
        :status="identity.status.value"
      />
      <button
        class="primary-action"
        type="button"
        data-origin-gesture="ignore"
        @click="origin.perform(goNext())"
      >
        Next: {{ nextPhoto.title }}
      </button>
      <div class="gesture-map">
        <span>← next photo</span>
        <span>↓ retained previous instance</span>
        <span>left edge → retained previous instance</span>
      </div>
    </main>
    <div class="edge-marker edge-marker--left">back edge</div>
  </OriginGestureSurface>
</template>
