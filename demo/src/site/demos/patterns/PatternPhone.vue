<script setup lang="ts">
import { computed } from "vue";
import {
  OriginScene,
  createOriginScene,
  type OriginView,
} from "@sugarcoat.sh/butter";
import HistoryRail from "../../components/HistoryRail.vue";
import Phone from "../../components/Phone.vue";

/** One fresh scene per pattern; remounting the component resets the demo. */
const props = defineProps<{ initial: () => OriginView }>();
const scene = createOriginScene({ initial: props.initial() });
// The drawer is dark, so the status bar turns light while it's open.
const light = computed(() =>
  scene.nodes.value.some(
    (node) => node.view.key === "menu" && node.state === "active",
  ),
);
</script>

<template>
  <div class="pattern-stage">
    <Phone class="pattern-phone" :light="light">
      <OriginScene :scene="scene" />
    </Phone>
    <HistoryRail :scene="scene" />
  </div>
</template>

<style scoped>
.pattern-stage {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 22px;
}
</style>
