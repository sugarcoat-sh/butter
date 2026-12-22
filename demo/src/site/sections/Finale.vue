<script setup lang="ts">
import InstallPill from "../components/InstallPill.vue";
import { links } from "../links";
</script>

<template>
  <section class="finale">
    <div class="finale-glow" aria-hidden="true" />
    <div class="page finale-inner">
      <h2 v-reveal class="display finale-title">
        Make the web <em>feel</em><br />native.
      </h2>
      <p v-reveal="80" class="lede finale-lede">
        One install, one scene, and your next transition follows the finger.
      </p>
      <div v-reveal="140" class="finale-actions">
        <InstallPill />
        <a class="btn btn--butter" :href="links.playground">
          Tune a transition <span class="arrow" aria-hidden="true">→</span>
        </a>
        <a class="btn" :href="links.readme">Read the guide</a>
      </div>
    </div>
  </section>
</template>

<style scoped>
.finale {
  position: relative;
  padding: clamp(120px, 16vw, 220px) 0 clamp(96px, 12vw, 160px);
  overflow: hidden;
  text-align: center;
}

.finale-glow {
  position: absolute;
  bottom: -40%;
  left: 50%;
  width: 1200px;
  height: 800px;
  border-radius: 50%;
  background: radial-gradient(
    closest-side,
    rgb(255 200 80 / 0.28),
    rgb(255 122 69 / 0.08) 60%,
    transparent
  );
  transform: translateX(-50%);
  pointer-events: none;
}

.finale-inner {
  position: relative;
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 30px;
}

.finale-title {
  font-size: clamp(64px, 11vw, 176px);
  line-height: 0.88;
}

.finale-lede {
  max-width: 520px;
}

.finale-actions {
  display: flex;
  flex-wrap: wrap;
  justify-content: center;
  gap: 12px;
}
</style>
