<script setup lang="ts">
import { ref } from "vue";
import {
  OriginGesture,
  forward,
  gesture,
  originView,
  slideLeft,
} from "@sugarcoat.sh/butter";
import NextView from "./NextView.vue";

const ready = ref(false);

const open = gesture.to
  .left()
  .navigate(() => forward(originView(NextView)))
  .onArm(() => (ready.value = true))
  .onDisarm(() => (ready.value = false))
  .animate(slideLeft);
</script>

<template>
  <OriginGesture
    class="screen"
    :gesture="open"
    @pointerup="ready = false"
    @pointercancel="ready = false"
  >
    <h1>Pull me left</h1>
    <p class="cue" :class="{ 'is-ready': ready }">
      {{ ready ? "Let go" : "Keep going" }}
    </p>
  </OriginGesture>
</template>
