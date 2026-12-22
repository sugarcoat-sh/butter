<script setup lang="ts">
import InstallPill from "../components/InstallPill.vue";
import HeroDemo from "../demos/hero/HeroDemo.vue";
import { links } from "../links";
</script>

<template>
  <section id="top" class="hero">
    <div class="page hero-grid">
      <div class="hero-copy">
        <a class="hero-badge" :href="links.npm">
          <span class="hero-badge-new">New</span>
          Butter 0.0.2 is on npm
          <span aria-hidden="true">→</span>
        </a>
        <h1 class="display hero-title">
          <span class="line"><span>Transitions</span></span>
          <span class="line"
            ><span>you can <em>grab.</em></span></span
          >
        </h1>
        <p class="lede hero-lede">
          Butter is a gesture-driven scene compositor for Vue&nbsp;3. Every
          transition follows the finger, can be caught mid-flight, and springs
          home with the velocity you let go at. PWAs and Capacitor apps finally
          move like the real thing.
        </p>
        <div class="hero-actions">
          <InstallPill />
          <a class="btn" :href="links.playground">
            Open the playground <span class="arrow" aria-hidden="true">→</span>
          </a>
        </div>
        <ul class="hero-facts">
          <li><strong>~12 kB</strong> gzipped</li>
          <li><strong>Vue 3.5+</strong> only peer</li>
          <li><strong>0</strong> routes to declare</li>
        </ul>
      </div>
      <HeroDemo />
    </div>
  </section>
</template>

<style scoped>
.hero {
  position: relative;
  padding: 120px 0 40px;
  min-height: 100svh;
}

.hero::before {
  /* A soft horizon line behind everything. */
  content: "";
  position: absolute;
  inset: 0;
  z-index: -2;
  background:
    radial-gradient(70% 50% at 70% 0%, rgb(255 190 70 / 0.1), transparent 70%),
    linear-gradient(180deg, transparent 60%, var(--ink));
}

.hero-grid {
  display: grid;
  grid-template-columns: minmax(0, 1.05fr) minmax(0, 1fr);
  align-items: center;
  gap: 40px;
}

.hero-copy {
  display: flex;
  flex-direction: column;
  align-items: flex-start;
  gap: 30px;
}

.hero-badge {
  display: inline-flex;
  align-items: center;
  gap: 10px;
  padding: 5px 14px 5px 5px;
  border: 1px solid var(--line-strong);
  border-radius: 999px;
  color: var(--cream-2);
  font-size: 13px;
  text-decoration: none;
  transition: border-color 0.2s;
  animation: rise 0.9s var(--ease-out) both;
}

.hero-badge:hover {
  border-color: rgb(255 214 90 / 0.45);
}

.hero-badge-new {
  padding: 2px 9px;
  border-radius: 999px;
  background: var(--butter);
  color: var(--ink);
  font-size: 11px;
  font-weight: 700;
  letter-spacing: 0.04em;
  text-transform: uppercase;
}

.hero-title {
  font-size: clamp(64px, 9.2vw, 142px);
  line-height: 0.9;
}

.hero-title .line {
  display: block;
  /* Clips the slide-up reveal. The extra room keeps the g in "grab" inside
     the clip: its descender drops below the line, and its swash reaches left
     of its letter box when "grab." wraps to the start of a line. Negative
     margins cancel the padding so the text doesn't move. */
  overflow: hidden;
  padding: 0 0.15em 0.2em;
  margin: 0 -0.15em -0.14em;
}

.hero-title .line > span {
  display: inline-block;
  animation: title-in 1.2s var(--ease-out) both;
}

.hero-title .line:nth-child(2) > span {
  animation-delay: 0.12s;
}

.hero-title em {
  padding-right: 0.06em;
}

.hero-lede {
  max-width: 540px;
  animation: rise 1s 0.3s var(--ease-out) both;
}

.hero-actions {
  display: flex;
  flex-wrap: wrap;
  gap: 12px;
  animation: rise 1s 0.42s var(--ease-out) both;
}

.hero-facts {
  display: flex;
  flex-wrap: wrap;
  gap: 8px 28px;
  color: var(--cream-3);
  font-size: 14px;
  animation: rise 1s 0.54s var(--ease-out) both;
}

.hero-facts strong {
  color: var(--cream);
  font-weight: 600;
}

@keyframes title-in {
  from {
    transform: translate3d(0, 105%, 0);
  }
}

@keyframes rise {
  from {
    opacity: 0;
    transform: translate3d(0, 20px, 0);
  }
}

@media (prefers-reduced-motion: reduce) {
  .hero * {
    animation: none !important;
  }
}

@media (max-width: 1020px) {
  .hero-grid {
    grid-template-columns: minmax(0, 1fr);
    gap: 24px;
  }

  .hero-copy {
    align-items: center;
    text-align: center;
  }

  .hero-actions,
  .hero-facts {
    justify-content: center;
  }
}

@media (max-width: 520px) {
  .hero {
    padding-top: 96px;
  }

  .hero-actions {
    width: 100%;
  }

  .hero-actions > * {
    justify-content: center;
    width: 100%;
  }
}
</style>
