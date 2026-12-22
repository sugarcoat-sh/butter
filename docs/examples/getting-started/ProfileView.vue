<script setup lang="ts">
import {
  OriginGesture,
  back,
  gesture,
  slideRight,
  useOrigin,
} from "@sugarcoat.sh/butter";

defineProps<{ name: string }>();

const origin = useOrigin();
const goBack = () => origin.tryPerform(back(slideRight));

const swipe = gesture.to
  .right()
  .navigate(() => back())
  .animate(slideRight);
</script>

<template>
  <OriginGesture class="screen screen--next" :gesture="swipe">
    <h1>Hello, {{ name }}</h1>
    <button type="button" @click="goBack">Back</button>
  </OriginGesture>
</template>
