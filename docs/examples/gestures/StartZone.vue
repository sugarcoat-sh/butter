<script setup lang="ts">
import {
  OriginGesture,
  forward,
  gesture,
  originView,
  slideLeft,
} from "@sugarcoat.sh/butter";
import NextView from "./NextView.vue";

const open = gesture.from
  .right("25%")
  .to.left()
  .navigate(() => forward(originView(NextView)))
  .animate(slideLeft);
</script>

<template>
  <OriginGesture class="screen" :gesture="open">
    <h1>Start in the strip</h1>
    <p>A swipe that begins anywhere else does nothing.</p>
    <div class="zone" aria-hidden="true" />
  </OriginGesture>
</template>
