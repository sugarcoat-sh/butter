<script setup lang="ts">
import { onBeforeUnmount, onMounted, ref } from "vue";
import { links } from "../links";
import Logo from "./Logo.vue";

const scrolled = ref(false);
const onScroll = () => (scrolled.value = window.scrollY > 24);
onMounted(() => {
  onScroll();
  window.addEventListener("scroll", onScroll, { passive: true });
});
onBeforeUnmount(() => window.removeEventListener("scroll", onScroll));
</script>

<template>
  <header class="nav" :class="{ 'is-scrolled': scrolled }">
    <div class="nav-inner">
      <a class="nav-brand" href="#top" aria-label="Butter home">
        <Logo />
        <span>Butter</span>
      </a>
      <nav class="nav-links" aria-label="Sections">
        <a href="#feel">Feel</a>
        <a href="#anatomy">Gestures</a>
        <a href="#patterns">Patterns</a>
        <a href="#retained">State</a>
        <a :href="links.docs">Docs</a>
      </nav>
      <div class="nav-actions">
        <a class="nav-icon" :href="links.github" aria-label="GitHub">
          <svg width="20" height="20" viewBox="0 0 24 24" fill="currentColor">
            <path
              d="M12 .5a11.5 11.5 0 0 0-3.64 22.41c.58.1.79-.25.79-.56v-2c-3.2.7-3.88-1.37-3.88-1.37-.53-1.33-1.28-1.69-1.28-1.69-1.05-.71.08-.7.08-.7 1.16.08 1.77 1.19 1.77 1.19 1.03 1.77 2.7 1.26 3.36.96.1-.75.4-1.26.73-1.55-2.55-.29-5.24-1.28-5.24-5.68 0-1.26.45-2.28 1.19-3.09-.12-.29-.52-1.46.11-3.05 0 0 .97-.31 3.17 1.18a11 11 0 0 1 5.77 0c2.2-1.49 3.17-1.18 3.17-1.18.63 1.59.23 2.76.11 3.05.74.81 1.19 1.83 1.19 3.09 0 4.41-2.69 5.38-5.25 5.67.41.36.78 1.06.78 2.14v3.17c0 .31.21.67.8.56A11.5 11.5 0 0 0 12 .5Z"
            />
          </svg>
        </a>
        <a class="nav-cta" :href="links.playground">
          Playground
          <span aria-hidden="true">→</span>
        </a>
      </div>
    </div>
  </header>
</template>

<style scoped>
.nav {
  position: fixed;
  top: 0;
  right: 0;
  left: 0;
  z-index: 90;
  padding: 14px 0;
  transition:
    background-color 0.3s,
    border-color 0.3s,
    padding 0.3s;
  border-bottom: 1px solid transparent;
}

.nav.is-scrolled {
  padding: 10px 0;
  border-bottom-color: var(--line);
  background: rgb(14 12 9 / 0.72);
  backdrop-filter: blur(18px) saturate(1.5);
  -webkit-backdrop-filter: blur(18px) saturate(1.5);
}

.nav-inner {
  display: flex;
  align-items: center;
  gap: 24px;
  width: var(--page);
  margin: 0 auto;
}

.nav-brand {
  display: flex;
  align-items: center;
  gap: 10px;
  font-family: var(--display);
  font-size: 28px;
  letter-spacing: -0.01em;
  text-decoration: none;
}

.nav-links {
  display: flex;
  gap: 4px;
  margin: 0 auto;
  padding: 4px;
  border: 1px solid var(--line);
  border-radius: 999px;
  background: rgb(255 255 255 / 0.02);
}

.nav-links a {
  padding: 6px 14px;
  border-radius: 999px;
  color: var(--cream-2);
  font-size: 14px;
  text-decoration: none;
  transition:
    color 0.2s,
    background-color 0.2s;
}

.nav-links a:hover {
  background: rgb(255 255 255 / 0.06);
  color: var(--cream);
}

.nav-actions {
  display: flex;
  align-items: center;
  gap: 10px;
}

.nav-icon {
  display: grid;
  place-items: center;
  width: 40px;
  height: 40px;
  border-radius: 50%;
  color: var(--cream-2);
  transition: color 0.2s;
}

.nav-icon:hover {
  color: var(--cream);
}

.nav-cta {
  display: flex;
  align-items: center;
  gap: 8px;
  height: 40px;
  padding: 0 18px;
  border-radius: 999px;
  background: var(--butter);
  color: var(--ink);
  font-size: 14px;
  font-weight: 600;
  text-decoration: none;
  transition: background-color 0.2s;
}

.nav-cta:hover {
  background: var(--butter-2);
}

@media (max-width: 860px) {
  .nav-links {
    display: none;
  }

  .nav-actions {
    margin-left: auto;
  }
}
</style>
