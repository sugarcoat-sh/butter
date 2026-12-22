<script setup lang="ts">
import { links } from "../links";
import Logo from "./Logo.vue";
</script>

<template>
  <footer class="footer">
    <div class="page footer-inner">
      <a class="footer-brand" href="#top">
        <Logo />
        <span>Butter</span>
      </a>
      <nav class="footer-links" aria-label="Resources">
        <a :href="links.readme">Guide</a>
        <a :href="links.docs">API reference</a>
        <a :href="links.architecture">Architecture</a>
        <a :href="links.playground">Playground</a>
        <a :href="links.github">GitHub</a>
        <a :href="links.npm">npm</a>
      </nav>
      <p class="footer-note">
        MIT licensed · Made by
        <a href="https://github.com/sugarcoat-sh">Sugarcoat</a>
      </p>
    </div>
  </footer>
</template>

<style scoped>
.footer {
  padding: 36px 0 48px;
  border-top: 1px solid var(--line);
}

.footer-inner {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  justify-content: space-between;
  gap: 20px 40px;
}

.footer-brand {
  display: flex;
  align-items: center;
  gap: 10px;
  font-family: var(--display);
  font-size: 26px;
  text-decoration: none;
}

.footer-links {
  display: flex;
  flex-wrap: wrap;
  gap: 8px 24px;
}

.footer-links a,
.footer-note a {
  color: var(--cream-2);
  font-size: 14px;
  text-decoration: none;
  transition: color 0.2s;
}

.footer-links a:hover,
.footer-note a:hover {
  color: var(--butter);
}

.footer-note {
  color: var(--cream-3);
  font-size: 14px;
}
</style>
