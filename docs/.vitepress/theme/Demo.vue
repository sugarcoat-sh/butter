<script setup lang="ts">
import {
  OriginScene,
  createOriginScene,
  originView,
} from "@sugarcoat.sh/butter";
import { ref, type Component } from "vue";

/**
 * A live example in a phone-sized frame: either a `view`, given a scene of its
 * own, or a whole app in the default slot.
 */
const props = defineProps<{ view?: Component; hint: string }>();

const generation = ref(0);
const sceneOf = (view: Component) =>
  createOriginScene({ initial: originView(view) });
</script>

<template>
  <figure class="demo">
    <div :key="generation" class="demo-screen vp-raw">
      <OriginScene v-if="props.view" :scene="sceneOf(props.view)" />
      <slot v-else />
    </div>
    <figcaption>
      <span>{{ hint }}</span>
      <button type="button" @click="generation++">Reset</button>
    </figcaption>
  </figure>
</template>

<style scoped>
.demo {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 14px;
  margin: 28px 0;
  padding: 28px 16px 20px;
  border: 1px solid var(--vp-c-divider);
  border-radius: 16px;
  background:
    radial-gradient(60% 60% at 50% 40%, rgb(255 205 80 / 0.14), transparent),
    var(--vp-c-bg-alt);
}

.demo-screen {
  width: min(300px, 100%);
  height: 460px;
  overflow: hidden;
  border: 8px solid #0b0a08;
  border-radius: 36px;
  box-shadow: 0 18px 50px rgb(0 0 0 / 0.28);
}

figcaption {
  display: flex;
  align-items: baseline;
  gap: 12px;
  color: var(--vp-c-text-2);
  font-size: 14px;
  line-height: 1.5;
}

figcaption button {
  flex: none;
  color: var(--vp-c-brand-1);
  font-weight: 500;
}

figcaption button:hover {
  text-decoration: underline;
}
</style>
