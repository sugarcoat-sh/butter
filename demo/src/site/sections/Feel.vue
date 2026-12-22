<script setup lang="ts">
import CompareDemo from "../demos/compare/CompareDemo.vue";
</script>

<template>
  <section id="feel" class="section feel">
    <div class="page">
      <header v-reveal class="section-head feel-head">
        <span class="eyebrow">01 — Feel</span>
        <h2 class="display">Feel the <em>difference.</em></h2>
        <p class="lede">
          Same app, same screens. Scroll the list, pick a filter, open
          something, then go back. Now try to drag. One of these is a web page
          pretending. The other one isn't pretending.
        </p>
      </header>
      <div v-reveal="100">
        <CompareDemo />
      </div>
    </div>
  </section>
</template>

<style scoped>
.feel-head {
  align-items: center;
  margin: 0 auto 80px;
  text-align: center;
}
</style>
