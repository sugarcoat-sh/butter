<script setup lang="ts">
import {
  computed,
  onBeforeUnmount,
  provide,
  ref,
  watch,
  watchEffect,
} from "vue";
import { originNodeScopeKey } from "../scene/origin";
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
/** Keep keyboard input out of a node that is no longer interactive. */
const blurFocusWithin = () => {
  const focused = document.activeElement;
  if (focused instanceof HTMLElement && host.value?.contains(focused))
    focused.blur();
};

/** Whether a live (unfinished) operation starts or ends at this node. */
const moving = computed(() =>
  props.scene.operations.value.some(
    ({ originKey, targetKey }) =>
      originKey === props.node.key || targetKey === props.node.key,
  ),
);

/*
 * `inert` and `aria-hidden` restyle the host's whole subtree when they change.
 * Losing interactivity usually happens in an operation's first frame (a tap
 * commits at once), which is already its most expensive one, so they wait
 * until the node's operations finish. Input is still blocked at once: the
 * composed style sets `pointer-events: none`, and focus leaves the node.
 *
 * Regaining interactivity applies at once: `inert` also removes the host from
 * hit testing, and a revealed node must accept the next gesture while the
 * operation that revealed it is still settling.
 */
const inert = ref(!interactive.value);
watch([interactive, moving], ([isInteractive, isMoving]) => {
  if (isInteractive) inert.value = false;
  else if (!isMoving) inert.value = true;
  else blurFocusWithin();
});
</script>

<template>
  <section
    ref="host"
    class="butter-node"
    :style="style"
    :data-origin-node="node.key"
    :data-origin-view="node.view.name ?? node.view.key"
    :data-origin-state="node.state"
    :aria-hidden="inert ? 'true' : undefined"
    :inert="inert ? true : undefined"
  >
    <!--
      Vue owns the component lifecycle normally. Adding another origin merely
      adds effect layers to this host; it does not replace this component VNode.
    -->
    <component :is="node.view.component" v-bind="node.view.props" />
  </section>
</template>
