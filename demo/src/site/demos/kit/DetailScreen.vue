<script setup lang="ts">
import { OriginGestureSurface } from "@sugarcoat.sh/butter";
import DetailContent from "./DetailContent.vue";
import { useStackNav } from "./nav";
import { detailView } from "./views";

const props = defineProps<{ index: number }>();
const { gestures, push, pop, canGoBack } = useStackNav(() =>
  detailView(props.index + 1),
);
</script>

<template>
  <OriginGestureSurface as="main" class="app app--detail" :gestures="gestures">
    <DetailContent
      :index="index"
      :can-go-back="canGoBack"
      @open="(n) => push(detailView(n))"
      @back="pop()"
    >
      <p class="hint">Drag right to go back · left for the next one</p>
    </DetailContent>
  </OriginGestureSurface>
</template>
