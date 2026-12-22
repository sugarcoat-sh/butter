<script setup lang="ts">
import { computed, shallowRef, watch } from "vue";
import type { OriginOperation, OriginScene } from "@sugarcoat.sh/butter";

const props = defineProps<{ scene: OriginScene; driver: "ghost" | "you" }>();

const live = computed(() => props.scene.operations.value.at(-1));
// Keep showing the last operation after it finishes, dimmed.
const last = shallowRef<OriginOperation>();
watch(live, (operation) => {
  if (operation) last.value = operation;
});
const shown = computed(() => live.value ?? last.value);

const nameOf = (key: string) =>
  props.scene.nodes.value.find((node) => node.key === key)?.view.name ?? "—";
// Names are captured while both nodes still exist.
const route = shallowRef({ from: "Home", to: "—", mode: "push" });
watch(live, (operation) => {
  if (!operation) return;
  route.value = {
    from: nameOf(operation.originKey),
    to: nameOf(operation.targetKey),
    mode: operation.history,
  };
});

const mounted = computed(() => props.scene.nodes.value.length);
const progress = computed(() => shown.value?.progress ?? 0);
const velocity = computed(() => shown.value?.velocity ?? 0);
const signed = (value: number) =>
  `${value >= 0 ? "+" : "−"}${Math.abs(value).toFixed(2)}`;
</script>

<template>
  <div class="hud" :class="{ 'is-idle': !live }" aria-hidden="true">
    <div class="hud-head">
      <span class="hud-dot" />
      <span>scene.operations</span>
      <span class="hud-driver">{{
        driver === "ghost" ? "autoplay" : "you"
      }}</span>
    </div>
    <div class="hud-route">
      <span>{{ route.from }}</span>
      <svg width="16" height="10" viewBox="0 0 16 10">
        <path
          d="M0 5h14m-4-4 4 4-4 4"
          fill="none"
          stroke="currentColor"
          stroke-width="1.5"
        />
      </svg>
      <span>{{ route.to }}</span>
      <em>{{ route.mode }}</em>
    </div>
    <div class="hud-row">
      <span>progress</span>
      <span class="hud-num">{{ progress.toFixed(2) }}</span>
    </div>
    <div class="hud-bar">
      <i :style="{ transform: `scaleX(${progress})` }" />
    </div>
    <div class="hud-row">
      <span>velocity</span>
      <span class="hud-num">{{ signed(velocity) }}/s</span>
    </div>
    <div class="hud-tags">
      <span :data-on="shown?.phase === 'interactive'">interactive</span>
      <span :data-on="shown?.phase === 'settling'">settling</span>
      <span :data-on="shown?.intent === 'commit'" data-tone="mint">commit</span>
      <span :data-on="shown?.intent === 'cancel'" data-tone="berry"
        >cancel</span
      >
    </div>
    <div class="hud-foot">
      {{ mounted }} mounted {{ mounted === 1 ? "view" : "views" }} · 0 routes
    </div>
  </div>
</template>

<style scoped>
.hud {
  width: 248px;
  padding: 14px 16px 12px;
  border: 1px solid var(--line-strong);
  border-radius: 18px;
  background: rgb(22 18 13 / 0.72);
  box-shadow: 0 30px 60px -20px rgb(0 0 0 / 0.7);
  font-family: var(--mono);
  font-size: 12px;
  backdrop-filter: blur(16px) saturate(1.4);
  -webkit-backdrop-filter: blur(16px) saturate(1.4);
}

.hud-head {
  display: flex;
  align-items: center;
  gap: 8px;
  margin-bottom: 12px;
  color: var(--cream-3);
}

.hud-dot {
  width: 7px;
  height: 7px;
  border-radius: 50%;
  background: var(--mint);
  box-shadow: 0 0 10px var(--mint);
  animation: pulse 1.6s ease-in-out infinite;
}

.is-idle .hud-dot {
  background: var(--cream-3);
  box-shadow: none;
  animation: none;
}

@keyframes pulse {
  50% {
    opacity: 0.35;
  }
}

.hud-driver {
  margin-left: auto;
  padding: 1px 7px;
  border-radius: 6px;
  background: rgb(255 214 90 / 0.14);
  color: var(--butter);
}

.hud-route {
  display: flex;
  align-items: center;
  gap: 8px;
  margin-bottom: 12px;
  overflow: hidden;
  color: var(--cream);
  font-family: var(--sans);
  font-size: 14px;
  font-weight: 600;
  white-space: nowrap;
}

.hud-route svg {
  flex: none;
  color: var(--butter);
}

.hud-route em {
  margin-left: auto;
  color: var(--cream-3);
  font-family: var(--mono);
  font-size: 11px;
  font-style: normal;
  font-weight: 400;
}

.hud-row {
  display: flex;
  justify-content: space-between;
  color: var(--cream-3);
}

.hud-num {
  color: var(--cream);
  font-variant-numeric: tabular-nums;
}

.hud-bar {
  height: 4px;
  margin: 6px 0 10px;
  overflow: hidden;
  border-radius: 2px;
  background: rgb(255 255 255 / 0.08);
}

.hud-bar i {
  display: block;
  height: 100%;
  background: linear-gradient(90deg, var(--butter-deep), var(--butter));
  transform-origin: left;
}

.hud-tags {
  display: flex;
  flex-wrap: wrap;
  gap: 5px;
  margin: 12px 0 10px;
}

.hud-tags span {
  padding: 2px 7px;
  border: 1px solid var(--line);
  border-radius: 6px;
  color: var(--cream-3);
  transition:
    color 0.15s,
    background-color 0.15s,
    border-color 0.15s;
}

.hud-tags span[data-on="true"] {
  border-color: rgb(255 214 90 / 0.4);
  background: rgb(255 214 90 / 0.12);
  color: var(--butter);
}

.hud-tags span[data-on="true"][data-tone="mint"] {
  border-color: rgb(127 224 176 / 0.4);
  background: rgb(127 224 176 / 0.12);
  color: var(--mint);
}

.hud-tags span[data-on="true"][data-tone="berry"] {
  border-color: rgb(255 111 142 / 0.4);
  background: rgb(255 111 142 / 0.12);
  color: var(--berry);
}

.hud-foot {
  padding-top: 10px;
  border-top: 1px solid var(--line);
  color: var(--cream-3);
  font-size: 11px;
}

.is-idle .hud-route,
.is-idle .hud-num {
  opacity: 0.6;
}
</style>
