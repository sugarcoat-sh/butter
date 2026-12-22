<script setup lang="ts">
import { OriginGestureSurface } from "@sugarcoat.sh/butter";
import HomeContent from "./HomeContent.vue";
import { useStackNav } from "./nav";
import { detailView } from "./views";

const { gestures, push } = useStackNav(() => detailView(0));
</script>

<template>
  <OriginGestureSurface as="main" class="app" :gestures="gestures">
    <HomeContent @open="(index) => push(detailView(index))" />
  </OriginGestureSurface>
</template>
