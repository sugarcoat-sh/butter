<script setup lang="ts">
import SiteFooter from "./components/SiteFooter.vue";
import SiteNav from "./components/SiteNav.vue";
import Anatomy from "./sections/Anatomy.vue";
import Engineering from "./sections/Engineering.vue";
import Feel from "./sections/Feel.vue";
import Finale from "./sections/Finale.vue";
import Hero from "./sections/Hero.vue";
import Manifesto from "./sections/Manifesto.vue";
import Marquee from "./sections/Marquee.vue";
import Patterns from "./sections/Patterns.vue";
import Platforms from "./sections/Platforms.vue";
import Retained from "./sections/Retained.vue";
</script>

<template>
  <SiteNav />
  <main>
    <Hero />
    <Marquee />
    <Feel />
    <Manifesto />
    <Anatomy />
    <Patterns />
    <Retained />
    <Engineering />
    <Platforms />
    <Finale />
  </main>
  <SiteFooter />
</template>
