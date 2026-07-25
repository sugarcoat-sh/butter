<script setup lang="ts">
import {
  above,
  back,
  gesture,
  OriginGestureSurface,
  originView,
  useOrigin,
  type OriginContext,
} from "@native-vue-router/core-v2";
import InstanceCard from "../components/InstanceCard.vue";
import { useDemoInstance } from "../lab-state";
import { dropEdgeDialog, unfocusPortal } from "../motions";
import EdgeDialogView from "./EdgeDialogView.vue";

const origin = useOrigin();
const identity = useDemoInstance("Predicate");

/*
 * This is deliberately not the built-in `edge` option. A down gesture's
 * built-in edge would be the top edge, while this lab wants down movement to
 * begin at the left edge. The predicate can describe that cross-axis rule—or
 * any safe area, shape, percentage, or exclusion zone the application needs.
 */
function dialogEdgeWidth(host: HTMLElement) {
  return Math.min(72, Math.max(36, host.clientWidth * 0.08));
}

const dialogView = () =>
  originView(
    EdgeDialogView,
    {
      openedBy: identity.instance,
      predicate: "x ≤ clamp(36px, 8%, 72px)",
    },
    { key: "edge-dialog", name: "Edge Dialog" },
  );

const openDialog = () => above(dialogView(), dropEdgeDialog);

const goBack = (context: OriginContext) =>
  context.canGoBack ? back(unfocusPortal) : null;

const dialogGesture = gesture.from
  .when(({ point, host }) => point.localX <= dialogEdgeWidth(host))
  .to.down()
  .navigate(() => above(dialogView()))
  .animate(dropEdgeDialog);

/*
 * The same physical left edge also supports a conventional rightward back
 * gesture. Both recognizers see pointer-down; their axis checks decide which
 * one captures once movement becomes unambiguous.
 */
const backGesture = gesture.from
  .left("clamp(36px, 8%, 72px)")
  .to.right()
  .navigate((context) => (context.canGoBack ? back() : null))
  .animate(unfocusPortal);

const gestures = [dialogGesture, backGesture] as const;

function backWithButton() {
  const action = goBack(origin.context.value);
  if (action) void origin.perform(action);
}
</script>

<template>
  <OriginGestureSurface
    as="main"
    class="lab-page predicate-view"
    :gestures="gestures"
  >
    <button
      class="view-back"
      type="button"
      data-origin-gesture="ignore"
      @click="backWithButton"
    >
      ← Labs
    </button>

    <div class="predicate-copy">
      <div class="eyebrow">Lab 06 · Predicate edge</div>
      <h1>Direction and starting edge are independent.</h1>
      <p>
        Begin inside the illuminated left rail and drag <strong>down</strong>. A
        custom predicate admits the pointer; the normal direction recognizer
        still handles axis capture, progress, velocity, and release.
      </p>

      <div class="predicate-code">
        <span>start predicate</span>
        <code>x ≤ clamp(36px, 8%, 72px)</code>
        <small>movement: down · built-in edge: intentionally omitted</small>
      </div>

      <InstanceCard
        label="Predicate origin"
        :instance="identity.instance"
        :status="identity.status.value"
      />

      <button
        class="primary-action"
        type="button"
        data-origin-gesture="ignore"
        @click="origin.perform(openDialog())"
      >
        Open accessibly without dragging
      </button>
    </div>

    <div class="predicate-edge" aria-hidden="true">
      <span>custom left-edge predicate</span>
      <div class="predicate-arrow">↓</div>
      <small>start here · pull down</small>
    </div>

    <div class="predicate-axis-note">
      A rightward drag on this same rail still performs edge-back.
    </div>
  </OriginGestureSurface>
</template>
