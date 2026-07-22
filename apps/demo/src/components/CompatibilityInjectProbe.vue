<script setup lang="ts">
import { computed, inject } from "vue";
import { useRoute } from "vue-router";
import {
  compatibilityLabContextKey,
  demoAppValueKey,
} from "../compatibility-lab";

defineProps<{ location: "route tree" | "teleport" }>();

const route = useRoute();
const appValue = inject(demoAppValueKey, "missing app injection");
const labContext = inject(compatibilityLabContextKey);
const labValue = computed(
  () => labContext?.routeLabel.value ?? "missing page injection",
);
</script>

<template>
  <article
    class="compat-probe"
    :data-testid="`inject-probe-${location.replace(' ', '-')}`"
  >
    <span class="compat-probe__badge">provide / inject · {{ location }}</span>
    <strong>{{ appValue }}</strong>
    <p>Page injection: {{ labValue }}</p>
    <p>Scoped route: {{ route.fullPath }}</p>
  </article>
</template>
