<script setup lang="ts">
import { inject } from "vue";
import { useRoute } from "vue-router";
import {
  compatibilityLabContextKey,
  demoAppValueKey,
  recordCompatibilityEvent,
} from "../compatibility-lab";

const props = defineProps<{ requestId: number }>();
const route = useRoute();
const appValue = inject(demoAppValueKey, "missing app injection");
const labContext = inject(compatibilityLabContextKey);

recordCompatibilityEvent(
  "Suspense",
  "async setup started",
  `request ${props.requestId}`,
);
await new Promise((resolve) => window.setTimeout(resolve, 750));
recordCompatibilityEvent(
  "Suspense",
  "async setup resolved",
  `request ${props.requestId}`,
);
</script>

<template>
  <article
    class="compat-probe compat-probe--resolved"
    data-testid="compat-suspense-ready"
  >
    <span class="compat-probe__badge">Suspense resolved</span>
    <strong>Async request {{ requestId }} complete</strong>
    <p>{{ appValue }}</p>
    <p>{{ labContext?.routeLabel.value }}</p>
    <p>{{ route.fullPath }}</p>
  </article>
</template>
