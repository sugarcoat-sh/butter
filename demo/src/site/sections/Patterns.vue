<script setup lang="ts">
import { computed, ref } from "vue";
import CodeBlock from "../components/CodeBlock.vue";
import PatternPhone from "../demos/patterns/PatternPhone.vue";
import { patterns, type PatternId } from "../demos/patterns/patterns";

const active = ref<PatternId>("sheet");
const pattern = computed(() => patterns.find((p) => p.id === active.value)!);
const generation = ref(0);
const reset = () => generation.value++;
</script>

<template>
  <section id="patterns" class="section patterns">
    <div class="page">
      <header v-reveal class="section-head">
        <span class="eyebrow">03 — Patterns</span>
        <h2 class="display">One primitive. <em>Every</em> pattern.</h2>
        <p class="lede">
          Sheets, drawers, zooms and checkout flows aren't separate components
          with separate rules. Each is a choreography plus a gesture, composed
          from the same few functions. Each phone runs a live scene, and the
          rail beneath it shows what's mounted.
        </p>
      </header>

      <div v-reveal="80" class="tabs" role="tablist" aria-label="Patterns">
        <button
          v-for="p in patterns"
          :key="p.id"
          type="button"
          role="tab"
          :aria-selected="active === p.id"
          @click="active = p.id"
        >
          {{ p.label }}
        </button>
      </div>

      <div v-reveal="140" class="pattern">
        <Transition name="swap" mode="out-in">
          <PatternPhone
            :key="`${active}-${generation}`"
            :initial="pattern.initial"
          />
        </Transition>
        <Transition name="swap" mode="out-in">
          <div :key="active" class="pattern-info">
            <h3 class="display">{{ pattern.title }}</h3>
            <p class="pattern-body">{{ pattern.body }}</p>
            <p class="pattern-tip">
              <span>Try it</span>{{ pattern.tip }}
              <button type="button" class="pattern-reset" @click="reset">
                Reset
              </button>
            </p>
            <ul class="pattern-api">
              <li v-for="item in pattern.api" :key="item">
                <code>{{ item }}</code>
              </li>
            </ul>
            <CodeBlock :code="pattern.code" :title="`${pattern.id}.ts`" />
          </div>
        </Transition>
      </div>
    </div>
  </section>
</template>

<style scoped>
.patterns {
  background: radial-gradient(
    60% 40% at 20% 40%,
    rgb(255 190 70 / 0.06),
    transparent 70%
  );
}

.tabs {
  display: flex;
  flex-wrap: wrap;
  gap: 6px;
  width: fit-content;
  margin: 56px 0 48px;
  padding: 5px;
  border: 1px solid var(--line);
  border-radius: 999px;
  background: rgb(255 255 255 / 0.02);
}

.tabs button {
  padding: 10px 20px;
  border: 0;
  border-radius: 999px;
  background: transparent;
  color: var(--cream-2);
  font-size: 15px;
  font-weight: 550;
  cursor: pointer;
  transition:
    background-color 0.25s,
    color 0.25s;
}

.tabs button:hover {
  color: var(--cream);
}

.tabs button[aria-selected="true"] {
  background: var(--butter);
  color: var(--ink);
}

.pattern {
  display: grid;
  grid-template-columns: auto minmax(0, 1fr);
  align-items: start;
  gap: clamp(40px, 6vw, 96px);
}

.pattern-info {
  display: flex;
  flex-direction: column;
  gap: 22px;
  padding-top: 24px;
}

.pattern-info h3 {
  font-size: clamp(38px, 4.2vw, 58px);
  line-height: 1;
}

.pattern-body {
  color: var(--cream-2);
  font-size: 17px;
  line-height: 1.65;
}

.pattern-tip {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 10px;
  padding: 14px 16px;
  border: 1px dashed rgb(255 214 90 / 0.35);
  border-radius: 14px;
  color: var(--cream);
  font-size: 15px;
}

.pattern-tip span {
  padding: 2px 8px;
  border-radius: 6px;
  background: var(--butter);
  color: var(--ink);
  font-family: var(--mono);
  font-size: 11px;
  font-weight: 600;
  text-transform: uppercase;
}

.pattern-reset {
  margin-left: auto;
  padding: 4px 12px;
  border: 1px solid var(--line-strong);
  border-radius: 99px;
  background: transparent;
  color: var(--cream-2);
  font-size: 13px;
  cursor: pointer;
}

.pattern-api {
  display: flex;
  flex-wrap: wrap;
  gap: 8px;
}

.pattern-api code {
  display: block;
  padding: 5px 10px;
  border: 1px solid var(--line);
  border-radius: 8px;
  color: var(--cream-2);
  font-family: var(--mono);
  font-size: 12px;
}

.swap-enter-active,
.swap-leave-active {
  transition:
    opacity 0.3s,
    transform 0.4s var(--ease-out);
}

.swap-enter-from {
  opacity: 0;
  transform: translateY(14px);
}

.swap-leave-to {
  opacity: 0;
  transform: translateY(-8px);
}

@media (max-width: 1000px) {
  .pattern {
    grid-template-columns: minmax(0, 1fr);
    justify-items: center;
  }

  .pattern-info {
    width: 100%;
  }
}
</style>
