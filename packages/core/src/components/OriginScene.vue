<script setup lang="ts">
import { onBeforeUnmount, ref, watchEffect } from "vue";
import type { OriginSceneProps } from "../scene/types";
import OriginNodeHost from "./OriginNodeHost.vue";

defineOptions({ name: "OriginScene" });

const props = withDefaults(defineProps<OriginSceneProps>(), { as: "div" });

const root = ref<HTMLElement | null>(null);
watchEffect(() => props.scene.registerContainer(root.value));
onBeforeUnmount(() => props.scene.registerContainer(null));
</script>

<template>
  <!--
    All component hosts are siblings. The operation graph is intentionally not
    mirrored as DOM ancestry because promoting Y after X→Y must not remount Y.
  -->
  <component
    :is="as"
    ref="root"
    class="butter-scene"
    :style="{
      position: 'relative',
      width: '100%',
      height: '100%',
      overflow: 'hidden',
      isolation: 'isolate',
    }"
  >
    <OriginNodeHost
      v-for="node in scene.nodes.value"
      :key="node.key"
      :scene="scene"
      :node="node"
    />
  </component>
</template>
