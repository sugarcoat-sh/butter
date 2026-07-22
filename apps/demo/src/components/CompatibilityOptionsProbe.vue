<script lang="ts">
import { defineComponent } from "vue";
import type { RouteLocationNormalizedLoaded } from "vue-router";
import { recordCompatibilityEvent } from "../compatibility-lab";

export default defineComponent({
  name: "CompatibilityOptionsProbe",
  props: {
    instanceName: { type: String, required: true },
    revision: { type: Number, required: true },
  },
  data: () => ({ localCount: 0 }),
  beforeCreate() {
    recordCompatibilityEvent(this.instanceName, "beforeCreate");
  },
  created() {
    recordCompatibilityEvent(this.instanceName, "created", this.routePath());
  },
  beforeMount() {
    recordCompatibilityEvent(this.instanceName, "beforeMount");
  },
  mounted() {
    recordCompatibilityEvent(this.instanceName, "mounted");
  },
  beforeUpdate() {
    recordCompatibilityEvent(this.instanceName, "beforeUpdate");
  },
  updated() {
    recordCompatibilityEvent(this.instanceName, "updated");
  },
  beforeUnmount() {
    recordCompatibilityEvent(this.instanceName, "beforeUnmount");
  },
  unmounted() {
    recordCompatibilityEvent(this.instanceName, "unmounted");
  },
  methods: {
    routePath() {
      return (this as unknown as { $route: RouteLocationNormalizedLoaded })
        .$route.fullPath;
    },
  },
});
</script>

<template>
  <article class="compat-probe" data-testid="options-lifecycle-probe">
    <span class="compat-probe__badge">Options API</span>
    <strong>{{ instanceName }}</strong>
    <p><code>$route</code>: {{ routePath() }}</p>
    <p>Revision {{ revision }} · local count {{ localCount }}</p>
    <button type="button" @click="localCount += 1">
      Increment local state
    </button>
  </article>
</template>
