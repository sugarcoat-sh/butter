<script setup lang="ts">
import { computed, onBeforeUnmount, provide, ref, watchEffect } from "vue";
import { originNodeScopeKey } from "../composables/useOrigin";
import type { OriginScene, OriginSceneNode } from "../scene/types";

defineOptions({ name: "OriginNodeHost" });

const props = defineProps<{
  scene: OriginScene;
  node: OriginSceneNode;
}>();

/*
 * This host is the stable physical home of the view component. It is keyed by
 * the scene node in OriginScene and never nested under another view. Only its
 * composed CSS style changes while operation edges are created and collapsed.
 */
const host = ref<HTMLElement | null>(null);
provide(originNodeScopeKey, {
  scene: props.scene,
  nodeKey: props.node.key,
});

watchEffect(() => {
  props.scene.registerElement(props.node.key, host.value);
});
onBeforeUnmount(() => props.scene.registerElement(props.node.key, null));

const style = computed(() => props.scene.styleForNode(props.node.key));
const interactive = computed(() =>
  props.scene.isNodeInteractive(props.node.key),
);
</script>

<template>
  <section
    ref="host"
    class="nvo-node"
    :style="style"
    :data-origin-node="node.key"
    :data-origin-view="node.view.name ?? node.view.key"
    :data-origin-state="node.state"
    :aria-hidden="interactive ? undefined : 'true'"
    :inert="interactive ? undefined : true"
  >
    <!--
      Vue owns the component lifecycle normally. Adding another origin merely
      adds effect layers to this host; it does not replace this component VNode.
    -->
    <component :is="node.view.component" v-bind="node.view.props" />
  </section>
</template>
