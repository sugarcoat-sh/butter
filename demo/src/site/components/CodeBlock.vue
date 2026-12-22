<script setup lang="ts">
import { computed, ref } from "vue";
import { tokenizeLines } from "../lib/highlight";

const props = withDefaults(
  defineProps<{
    code: string;
    title?: string;
    /** 1-based line numbers to emphasise; others dim while any is set. */
    focus?: readonly number[];
    copyable?: boolean;
  }>(),
  { focus: () => [], copyable: true },
);

const lines = computed(() => tokenizeLines(props.code.replace(/\n$/, "")));
const copied = ref(false);

async function copy() {
  try {
    await navigator.clipboard.writeText(props.code);
    copied.value = true;
    setTimeout(() => (copied.value = false), 1600);
  } catch {
    // Clipboard may be unavailable (insecure origin); nothing to do.
  }
}
</script>

<template>
  <figure class="code" :class="{ 'has-focus': focus.length }">
    <header v-if="title || copyable" class="code-head">
      <span class="code-dots" aria-hidden="true"><i /><i /><i /></span>
      <span class="code-title">{{ title }}</span>
      <button v-if="copyable" type="button" class="code-copy" @click="copy">
        {{ copied ? "Copied" : "Copy" }}
      </button>
    </header>
    <pre><code><span
      v-for="(line, index) in lines"
      :key="index"
      class="line"
      :class="{ 'is-focus': focus.includes(index + 1) }"
    ><span
      v-for="(token, t) in line"
      :key="t"
      :class="`t-${token.kind}`"
    >{{ token.text }}</span>
</span></code></pre>
  </figure>
</template>

<style scoped>
.code {
  overflow: hidden;
  border: 1px solid var(--line);
  border-radius: 18px;
  background: linear-gradient(180deg, #17130e, #110e0a);
  box-shadow: 0 30px 80px -40px rgb(0 0 0 / 0.9);
}

.code-head {
  display: flex;
  align-items: center;
  gap: 14px;
  height: 44px;
  padding: 0 14px 0 16px;
  border-bottom: 1px solid var(--line);
}

.code-dots {
  display: flex;
  gap: 6px;
}

.code-dots i {
  width: 10px;
  height: 10px;
  border-radius: 50%;
  background: var(--ink-4);
}

.code-title {
  flex: 1;
  color: var(--cream-3);
  font-family: var(--mono);
  font-size: 12px;
}

.code-copy {
  padding: 4px 10px;
  border: 1px solid var(--line);
  border-radius: 8px;
  background: transparent;
  color: var(--cream-2);
  font-family: var(--mono);
  font-size: 11px;
  cursor: pointer;
}

.code-copy:hover {
  border-color: var(--line-strong);
  color: var(--cream);
}

pre {
  margin: 0;
  padding: 18px 0;
  overflow-x: auto;
  font-family: var(--mono);
  font-size: 13px;
  line-height: 1.75;
  tab-size: 2;
}

.line {
  display: block;
  padding: 0 20px;
  border-left: 2px solid transparent;
  transition:
    opacity 0.3s,
    background-color 0.3s,
    border-color 0.3s;
}

.has-focus .line {
  opacity: 0.32;
}

.has-focus .line.is-focus {
  opacity: 1;
  border-left-color: var(--butter);
  background: rgb(255 214 90 / 0.06);
}

.t-keyword {
  color: #ff9b6b;
}
.t-string {
  color: #b8e08a;
}
.t-number {
  color: #ffb86b;
}
.t-comment {
  color: rgb(246 239 226 / 0.36);
  font-style: italic;
}
.t-function {
  color: var(--butter);
}
.t-property {
  color: #9ecbff;
}
.t-type {
  color: #f6c3ff;
}
.t-tag {
  color: #ff9b6b;
}
.t-punct {
  color: rgb(246 239 226 / 0.55);
}
.t-plain {
  color: var(--cream);
}
</style>
