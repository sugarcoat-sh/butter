<script setup lang="ts">
import {
  OriginGesture,
  back,
  gesture,
  slideRight,
  useOrigin,
} from "@sugarcoat.sh/butter";

const origin = useOrigin();
const swipe = gesture.to
  .right()
  .navigate(() => back())
  .animate(slideRight);
</script>

<template>
  <OriginGesture class="screen screen--next" :gesture="swipe">
    <h1>Opened</h1>
    <p>Swipe right to go back.</p>
    <button type="button" @click="origin.tryPerform(back(slideRight))">
      Back
    </button>
  </OriginGesture>
</template>
