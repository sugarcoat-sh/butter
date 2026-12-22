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

const cue = ref("");
const clear = () => (cue.value = "");

const open = gesture.to
  .left()
  .navigate(() => forward(originView(NextView)))
  .onArm(() => (cue.value = "Let go to open"))
  .onDisarm(() => (cue.value = "Keep pulling"))
  .onCommit(clear)
  .onCancel(clear)
  .animate(slideLeft);
</script>

<template>
  <OriginGesture class="screen" :gesture="open">
    <h1>Pull me left</h1>
    <p v-if="cue" class="cue">{{ cue }}</p>
  </OriginGesture>
</template>
