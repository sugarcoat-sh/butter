<script setup lang="ts">
import XrayDemo from "../demos/xray/XrayDemo.vue";
</script>

<template>
  <section id="retained" class="section retained">
    <div class="page">
      <header v-reveal class="section-head">
        <span class="eyebrow">04 — State</span>
        <h2 class="display">Nothing <em>unmounts.</em></h2>
        <p class="lede">
          Go ten screens deep and every one of them is still there: the same
          component instance, the same DOM, the same scroll offset, the same
          half-typed note. Back doesn't rebuild the previous screen from a URL.
          It reveals the one that never left.
        </p>
        <ul class="retained-points">
          <li>No <code>&lt;KeepAlive&gt;</code></li>
          <li>No scroll restoration</li>
          <li>No state rehydration</li>
          <li>
            Parked views are <code>inert</code> and <code>aria-hidden</code>
          </li>
        </ul>
      </header>
      <div v-reveal="100" class="retained-demo">
        <XrayDemo />
      </div>
    </div>
  </section>
</template>

<style scoped>
.retained-points {
  display: flex;
  flex-wrap: wrap;
  gap: 8px;
}

.retained-points li {
  padding: 6px 14px;
  border: 1px solid var(--line-strong);
  border-radius: 999px;
  color: var(--cream-2);
  font-size: 14px;
}

.retained-points code {
  color: var(--butter);
  font-family: var(--mono);
  font-size: 13px;
}

.retained-demo {
  margin-top: 72px;
}
</style>
