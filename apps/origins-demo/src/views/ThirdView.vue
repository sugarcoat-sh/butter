<script setup lang="ts">
import {
  above,
  back,
  gesture,
  OriginGestureSurface,
  originView,
  slideRight,
} from "@native-vue-router/core-v2";
import InstanceCard from "../components/InstanceCard.vue";
import { useDemoInstance } from "../lab-state";
import { arcSlide } from "../motions";
import FourthView from "./FourthView.vue";

defineProps<{ createdBy?: string }>();

const identity = useDemoInstance("Z");
const fourthView = () =>
  originView(
    FourthView,
    { chain: `X → Y → ${identity.instance}` },
    { key: "fourth", name: "Omega" },
  );
const forwardGesture = gesture.to
  .left()
  .navigate(() => above(fourthView()))
  .animate(arcSlide);
const backGesture = gesture
  // .from.left("clamp(24px, 8%, 64px)")
  // .from.left("20%")
  .to.right()
  .navigate((context) => (context.canGoBack ? back() : null))
  .animate(slideRight);
const gestures = [forwardGesture, backGesture] as const;
</script>

<template>
  <OriginGestureSurface
    as="main"
    class="lab-page chain-view view-three"
    :gestures="gestures"
  >
    <div class="eyebrow">Chain stress test · Origin Z</div>
    <h1>Now add an arc while two frames may still be moving.</h1>
    <p>
      Z inherits X→Y and Y→Z motion, then originates its own frame contribution.
      The shared frame lifts both Z and Ω through a small arc.
    </p>
    <div class="proof">
      Created by Y instance <strong>{{ createdBy }}</strong>
    </div>
    <InstanceCard
      label="Z Vue instance"
      :instance="identity.instance"
      :status="identity.status.value"
    />
    <div class="gesture-hint">Swipe left for Ω <span>→</span></div>
    <div class="edge-marker edge-marker--left">back edge</div>
  </OriginGestureSurface>
</template>
