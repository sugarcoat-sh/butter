<script setup lang="ts">
import { computed } from "vue";
import type { OriginScene } from "@sugarcoat.sh/butter";

const props = defineProps<{ scene: OriginScene }>();
const nodes = computed(() =>
  props.scene.nodes.value.map((node) => ({
    key: node.key,
    name: node.view.name ?? node.view.key ?? "view",
    state: node.state,
  })),
);
</script>

<template>
  <div class="rail" aria-label="Mounted views">
    <span class="rail-label">scene.nodes</span>
    <TransitionGroup name="rail" tag="ol" class="rail-list">
      <li v-for="node in nodes" :key="node.key" :data-state="node.state">
        <strong>{{ node.name }}</strong>
        <small>{{ node.state }}</small>
      </li>
    </TransitionGroup>
  </div>
</template>

<style scoped>
.rail {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 10px;
  font-family: var(--mono);
  font-size: 11px;
}

.rail-label {
  color: var(--cream-3);
}

.rail-list {
  display: flex;
  flex-wrap: wrap;
  justify-content: center;
  gap: 6px;
  min-height: 46px;
}

.rail-list li {
  display: flex;
  flex-direction: column;
  align-items: flex-start;
  padding: 6px 12px;
  border: 1px solid var(--line);
  border-radius: 12px;
  background: rgb(255 255 255 / 0.02);
  transition:
    background-color 0.3s,
    border-color 0.3s,
    opacity 0.3s;
}

.rail-list strong {
  color: var(--cream);
  font-family: var(--sans);
  font-size: 13px;
  font-weight: 600;
}

.rail-list small {
  color: var(--cream-3);
}

.rail-list li[data-state="active"] {
  border-color: rgb(255 214 90 / 0.5);
  background: rgb(255 214 90 / 0.1);
}

.rail-list li[data-state="active"] small {
  color: var(--butter);
}

.rail-list li[data-state="transitioning"] small {
  color: var(--toast);
}

.rail-list li[data-state="exposed"] small {
  color: var(--mint);
}

.rail-list li[data-state="parked"] {
  opacity: 0.6;
}

.rail-enter-from,
.rail-leave-to {
  opacity: 0;
  transform: translateY(6px) scale(0.9);
}

.rail-enter-active,
.rail-leave-active {
  transition:
    opacity 0.3s,
    transform 0.4s var(--ease-out);
}

.rail-leave-active {
  position: absolute;
}
</style>
