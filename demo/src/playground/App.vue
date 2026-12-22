<script setup lang="ts">
import { ref, shallowRef } from "vue";
import { createOriginScene } from "@sugarcoat.sh/butter";
import CodePanel from "./components/CodePanel.vue";
import ControlsPanel from "./components/ControlsPanel.vue";
import SceneInspector from "./components/SceneInspector.vue";
import Simulator from "./components/Simulator.vue";
import { homeView } from "./screens/views";

const createScene = () => createOriginScene({ initial: homeView() });
const scene = shallowRef(createScene());
/*
 * Node keys are only unique within one scene, so a replacement scene must
 * remount the simulator rather than patch the old scene's hosts.
 */
const generation = ref(0);

function reset() {
  scene.value = createScene();
  generation.value += 1;
}
</script>

<template>
  <div class="app">
    <header class="app-header">
      <h1><a class="app-home" href="../">Butter</a> <span>Playground</span></h1>
      <a href="https://www.npmjs.com/package/@sugarcoat.sh/butter"
        >@sugarcoat.sh/butter</a
      >
    </header>
    <aside class="app-controls">
      <ControlsPanel />
    </aside>
    <main class="app-stage">
      <Simulator :key="generation" :scene="scene" @reset="reset" />
    </main>
    <aside class="app-output">
      <CodePanel />
      <SceneInspector :scene="scene" />
    </aside>
  </div>
</template>
