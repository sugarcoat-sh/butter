<script setup lang="ts">
import {
  OriginScene,
  createOriginScene,
  originView,
} from "@sugarcoat.sh/butter";
import "@sugarcoat.sh/butter/style.css";
import HomeView from "./HomeView.vue";

const scene = createOriginScene({ initial: originView(HomeView) });
</script>

<template>
  <OriginScene :scene="scene" />
</template>
