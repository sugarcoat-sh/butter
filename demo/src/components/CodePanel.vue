<script setup lang="ts">
import { computed, ref } from "vue";
import { generateCode } from "../playground/codegen";
import { config } from "../playground/store";

const code = computed(() => generateCode(config));
const copied = ref(false);
let resetTimer: ReturnType<typeof setTimeout> | undefined;

async function copy() {
  await navigator.clipboard.writeText(code.value);
  copied.value = true;
  clearTimeout(resetTimer);
  resetTimer = setTimeout(() => (copied.value = false), 1500);
}
</script>

<template>
  <section class="card code-panel">
    <header>
      <h2>Code</h2>
      <button type="button" class="button" @click="copy">
        {{ copied ? "Copied" : "Copy" }}
      </button>
    </header>
    <pre><code>{{ code }}</code></pre>
  </section>
</template>
