<script setup lang="ts">
import AnatomyDemo from "../demos/anatomy/AnatomyDemo.vue";
</script>

<template>
  <section id="anatomy" class="section">
    <div class="page">
      <header v-reveal class="section-head anatomy-head">
        <span class="eyebrow">02 — Gestures</span>
        <h2 class="display">Gestures that read like <em>sentences.</em></h2>
        <p class="lede">
          Where a touch may begin, which way it goes, when letting go commits,
          what it opens and how it moves: five separate decisions in one
          immutable chain, declared by the screen that owns them. Pick a line to
          see it on the phone, then drag from the left edge.
        </p>
      </header>
      <div v-reveal="100">
        <AnatomyDemo />
      </div>
    </div>
  </section>
</template>

<style scoped>
.anatomy-head {
  margin-bottom: 72px;
}
</style>
