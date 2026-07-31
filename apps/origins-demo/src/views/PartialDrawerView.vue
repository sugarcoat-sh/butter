<script setup lang="ts">
import {
  OriginGesture,
  back,
  gesture,
  useOrigin,
} from "@native-vue-router/core-v2";
import InstanceCard from "../components/InstanceCard.vue";
import { useDemoInstance } from "../lab-state";
import { partialDrawerClose } from "../motions";

defineProps<{ openedFrom: string }>();

const origin = useOrigin();
const identity = useDemoInstance("Drawer");

const closeGesture = gesture.to
  .left()
  .navigate((context) => (context.canGoBack ? back() : null))
  .animate(partialDrawerClose);

function closeDrawer() {
  if (origin.context.value.canGoBack)
    void origin.perform(back(partialDrawerClose));
}
</script>

<template>
  <OriginGesture class="partial-drawer-layer" :gesture="closeGesture">
    <aside class="partial-drawer-panel">
      <header>
        <div>
          <div class="eyebrow">Two-thirds destination</div>
          <h1>Workspace</h1>
        </div>
        <button
          type="button"
          data-origin-gesture="ignore"
          aria-label="Close drawer"
          @click="closeDrawer"
        >
          ×
        </button>
      </header>

      <p>
        This drawer is its own Vue view and history entry. It did not copy,
        teleport, or remount the page visible beside it.
      </p>

      <div class="partial-drawer-list">
        <button type="button" data-origin-gesture="ignore">
          <span>01</span>
          Recent activity
        </button>
        <button type="button" data-origin-gesture="ignore">
          <span>02</span>
          Shared with me
        </button>
        <button type="button" data-origin-gesture="ignore">
          <span>03</span>
          Offline files
        </button>
      </div>

      <InstanceCard
        label="Drawer instance"
        :instance="identity.instance"
        :status="identity.status.value"
      />
      <small>
        Opened over {{ openedFrom }} · swipe left or tap the exposed third to
        close.
      </small>
    </aside>

    <button
      class="partial-drawer-backdrop"
      type="button"
      aria-label="Close drawer from exposed page"
      @click="closeDrawer"
    />
  </OriginGesture>
</template>
