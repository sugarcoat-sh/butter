<script setup lang="ts">
import { ref } from "vue";
import {
  OriginGesture,
  back,
  gesture,
  useOrigin,
  type OriginContext,
} from "@native-vue-router/core-v2";
import InstanceCard from "../components/InstanceCard.vue";
import { useDemoInstance } from "../lab-state";
import { liftEdgeDialog } from "../motions";

defineProps<{
  openedBy?: string;
  predicate?: string;
}>();

const origin = useOrigin();
const identity = useDemoInstance("Dialog");
const selected = ref("Motion");

const dismiss = (context: OriginContext) =>
  context.canGoBack ? back(liftEdgeDialog) : null;

const dismissGesture = gesture.to
  .up()
  .navigate((context) => (context.canGoBack ? back() : null))
  .animate(liftEdgeDialog);

function close() {
  const action = dismiss(origin.context.value);
  if (action) void origin.perform(action);
}
</script>

<template>
  <OriginGesture class="edge-dialog-overlay" :gesture="dismissGesture">
    <button
      class="edge-dialog-backdrop"
      type="button"
      data-origin-gesture="ignore"
      aria-label="Close edge dialog"
      @click="close"
    />

    <section
      class="edge-dialog"
      role="dialog"
      aria-modal="true"
      aria-labelledby="edge-dialog-title"
    >
      <header>
        <div>
          <div class="eyebrow">Custom-origin dialog</div>
          <h1 id="edge-dialog-title">Dropped from the top.</h1>
        </div>
        <button
          type="button"
          data-origin-gesture="ignore"
          aria-label="Close dialog"
          @click="close"
        >
          ×
        </button>
      </header>

      <p>
        The target is a normal scene component. Its content is anchored left,
        while the operation moves the target frame from top to bottom.
      </p>

      <dl class="dialog-facts">
        <div>
          <dt>Admitted by</dt>
          <dd>{{ predicate }}</dd>
        </div>
        <div>
          <dt>Origin instance</dt>
          <dd>{{ openedBy }}</dd>
        </div>
        <div>
          <dt>Placement</dt>
          <dd>above</dd>
        </div>
      </dl>

      <fieldset>
        <legend>Dialog-local state</legend>
        <button
          v-for="option in ['Motion', 'Gesture', 'Scene']"
          :key="option"
          type="button"
          data-origin-gesture="ignore"
          :class="{ selected: selected === option }"
          @click="selected = option"
        >
          {{ option }}
        </button>
      </fieldset>

      <InstanceCard
        label="Dialog instance"
        :instance="identity.instance"
        :status="identity.status.value"
      />

      <footer>
        <strong>Swipe up anywhere on the panel to dismiss.</strong>
        <small
          >The reverse operation reveals the retained origin instance.</small
        >
      </footer>
    </section>
  </OriginGesture>
</template>
