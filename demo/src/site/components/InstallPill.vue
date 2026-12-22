<script setup lang="ts">
import { ref } from "vue";

const command = "npm i @sugarcoat.sh/butter";
const copied = ref(false);

async function copy() {
  try {
    await navigator.clipboard.writeText(command);
    copied.value = true;
    setTimeout(() => (copied.value = false), 1600);
  } catch {
    // Clipboard unavailable; the command is still selectable.
  }
}
</script>

<template>
  <button type="button" class="install" @click="copy">
    <span class="install-prompt" aria-hidden="true">$</span>
    <code>{{ command }}</code>
    <span class="install-state" :class="{ 'is-copied': copied }">
      <svg
        v-if="!copied"
        width="15"
        height="15"
        viewBox="0 0 24 24"
        aria-hidden="true"
      >
        <rect
          x="8"
          y="8"
          width="12"
          height="12"
          rx="3"
          fill="none"
          stroke="currentColor"
          stroke-width="2"
        />
        <path
          d="M16 8V6a2 2 0 0 0-2-2H6a2 2 0 0 0-2 2v8a2 2 0 0 0 2 2h2"
          fill="none"
          stroke="currentColor"
          stroke-width="2"
        />
      </svg>
      <svg v-else width="15" height="15" viewBox="0 0 24 24" aria-hidden="true">
        <path
          d="m5 12.5 4.5 4.5L19 7.5"
          fill="none"
          stroke="currentColor"
          stroke-width="2.4"
          stroke-linecap="round"
          stroke-linejoin="round"
        />
      </svg>
      <span class="sr-only">{{
        copied ? "Copied" : "Copy install command"
      }}</span>
    </span>
  </button>
</template>

<style scoped>
.install {
  display: inline-flex;
  align-items: center;
  gap: 12px;
  height: 52px;
  padding: 0 10px 0 20px;
  border: 1px solid var(--line-strong);
  border-radius: 999px;
  background: rgb(0 0 0 / 0.35);
  font-family: var(--mono);
  font-size: 14px;
  cursor: copy;
  backdrop-filter: blur(8px);
  transition: border-color 0.2s;
}

.install:hover {
  border-color: rgb(255 214 90 / 0.45);
}

.install-prompt {
  color: var(--butter);
}

code {
  font-family: inherit;
  color: var(--cream);
}

.install-state {
  display: grid;
  place-items: center;
  width: 34px;
  height: 34px;
  border-radius: 50%;
  background: rgb(255 255 255 / 0.06);
  color: var(--cream-2);
  transition:
    background-color 0.2s,
    color 0.2s;
}

.install-state.is-copied {
  background: var(--mint);
  color: var(--ink);
}
</style>
