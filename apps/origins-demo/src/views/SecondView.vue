<script setup lang="ts">
import {
  above,
  back,
  gesture,
  OriginGestureSurface,
  originView,
  slideLeft,
  slideRight,
} from "@native-vue-router/core-v2";
import InstanceCard from "../components/InstanceCard.vue";
import { useDemoInstance } from "../lab-state";
import ThirdView from "./ThirdView.vue";

defineProps<{ openedAt?: string; createdBy?: string }>();

const identity = useDemoInstance("Y");
const thirdView = () =>
  originView(
    ThirdView,
    { createdBy: identity.instance },
    { key: "third", name: "Third" },
  );
const forwardGesture = gesture.to
  .left()
  .navigate(() => above(thirdView()))
  .animate(slideLeft);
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
    class="lab-page chain-view view-two"
    :gestures="gestures"
  >
    <div class="eyebrow">Chain stress test · Origin Y</div>
    <h1>Y can move while X is still moving it.</h1>
    <p>
      X→Y supplies Y's inherited coordinate frame. This Y→Z gesture adds a
      second transform layer inside that frame.
    </p>
    <div class="metric-grid">
      <div>
        <span>Created by X</span>
        <strong>{{ createdBy }}</strong>
      </div>
      <div>
        <span>Created at</span>
        <strong>{{ openedAt ?? "unknown" }}</strong>
      </div>
    </div>
    <InstanceCard
      label="Y Vue instance"
      :instance="identity.instance"
      :status="identity.status.value"
    />
    <div class="gesture-hint">Swipe left again <span>→</span></div>
    <div class="edge-marker edge-marker--left">back edge</div>
  </OriginGestureSurface>
</template>
