<script setup lang="ts">
import type { OriginScene } from "@sugarcoat.sh/butter";

defineProps<{ scene: OriginScene }>();
</script>

<template>
  <section class="card inspector">
    <h2>Scene</h2>
    <ol class="inspector-nodes">
      <li v-for="node in scene.nodes.value" :key="node.key">
        <span>{{ node.view.name }}</span>
        <span class="badge" :data-state="node.state">{{ node.state }}</span>
      </li>
    </ol>
    <template v-if="scene.operations.value.length">
      <h3>Operations</h3>
      <div
        v-for="operation in scene.operations.value"
        :key="operation.id"
        class="inspector-operation"
      >
        <span>{{ operation.choreography.name }} · {{ operation.phase }}</span>
        <progress :value="operation.progress" max="1" />
      </div>
    </template>
  </section>
</template>
