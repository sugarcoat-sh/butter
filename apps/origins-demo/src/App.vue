<script setup lang="ts">
import {
  OriginScene,
  createOriginScene,
  originView,
} from "@native-vue-router/core-v2";
import { labEvents } from "./lab-state";
import HubView from "./views/HubView.vue";

/*
 * This scene is the entire application state for the experiment. There is no
 * Vue Router installation, route table, URL, or hidden RouterView.
 */
const scene = createOriginScene({
  initial: originView(HubView, undefined, {
    key: "origins-lab",
    name: "Origins Lab",
  }),
});
</script>

<template>
  <div class="demo-shell">
    <OriginScene :scene="scene" />

    <details class="scene-debug">
      <summary>
        <span
          class="debug-pulse"
          :class="{ live: scene.operations.value.length }"
        />
        {{ scene.nodes.value.length }} node{{
          scene.nodes.value.length === 1 ? "" : "s"
        }}
      </summary>
      <div class="debug-content" aria-live="polite">
        <section>
          <strong>Scene graph</strong>
          <ol>
            <li v-for="node in scene.nodes.value" :key="node.key">
              <span>
                {{ node.view.name }}
                <em :class="`node-state node-state--${node.state}`">
                  {{ node.state }}
                </em>
              </span>
              <code>{{ node.key.split("::").at(-1) }}</code>
            </li>
          </ol>
        </section>
        <section v-if="scene.operations.value.length">
          <strong>Animation edges</strong>
          <div
            v-for="operation in scene.operations.value"
            :key="operation.id"
            class="debug-operation"
          >
            <span>{{ operation.choreography.name }}</span>
            <progress :value="operation.progress" max="1" />
            <small>
              {{ operation.phase }} ·
              {{ Math.round(operation.progress * 100) }}%
            </small>
          </div>
        </section>
        <section>
          <strong>Recent Vue lifecycle</strong>
          <ul class="event-log">
            <li v-for="event in labEvents.slice(0, 6)" :key="event.id">
              <time>{{ event.time }}</time>
              {{ event.message }}
            </li>
          </ul>
        </section>
      </div>
    </details>
  </div>
</template>
