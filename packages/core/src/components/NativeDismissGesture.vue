<script setup lang="ts">
import { computed, onBeforeUnmount, ref, useAttrs } from "vue";
import { shouldIgnoreGesture } from "./gestures";
import { useNativeRouter } from "./lifecycle";

defineOptions({ name: "NativeDismissGesture", inheritAttrs: false });

defineProps({
  as: { type: String, default: "div" },
});
const attrs = useAttrs();
const passthroughAttrs = computed(() => {
  const result = { ...attrs };
  delete result.onPointerdown;
  delete result.onPointermove;
  delete result.onPointerup;
  delete result.onPointercancel;
  return result;
});
const runtime = useNativeRouter();
const root = ref<HTMLElement | null>(null);
let pointerId = -1;
let startX = 0;
let startY = 0;
let lastY = 0;
let lastTime = 0;
let captured = false;
let beginPromise: Promise<number | null> | null = null;
let ending = false;
let progress = 0;
let velocity = 0;

function reset() {
  pointerId = -1;
  captured = false;
  beginPromise = null;
  ending = false;
  progress = 0;
  velocity = 0;
}

function down(event: PointerEvent) {
  if (
    !event.isPrimary ||
    event.button !== 0 ||
    shouldIgnoreGesture(event.target)
  )
    return;
  event.stopPropagation();
  pointerId = event.pointerId;
  startX = event.clientX;
  startY = lastY = event.clientY;
  lastTime = event.timeStamp;
  captured = false;
  beginPromise = null;
  ending = false;
  progress = 0;
  velocity = 0;
}

async function move(event: PointerEvent) {
  if (event.pointerId !== pointerId) return;
  const dx = event.clientX - startX;
  const dy = event.clientY - startY;
  if (!captured) {
    if (dy < 8 || Math.abs(dy) < Math.abs(dx) * 1.15) return;
    captured = true;
    ending = false;
    root.value?.setPointerCapture(pointerId);
    beginPromise = runtime.beginInteractive("dismiss", undefined, {
      direction: "back",
    });
  }
  event.preventDefault();
  progress = Math.max(
    0,
    Math.min(
      1,
      dy / Math.max(1, root.value?.clientHeight ?? window.innerHeight),
    ),
  );
  const height = Math.max(1, root.value?.clientHeight ?? window.innerHeight);
  velocity =
    ((event.clientY - lastY) * 1000) /
    (Math.max(8, event.timeStamp - lastTime) * height);
  lastY = event.clientY;
  lastTime = event.timeStamp;
  const pending = beginPromise;
  if (pending) {
    const id = await pending;
    if (pending !== beginPromise || ending) return;
    if (id === null) return reset();
    runtime.updateInteractive(progress, velocity);
  }
}

async function up(event: PointerEvent) {
  if (event.pointerId !== pointerId) return;
  ending = true;
  const pending = beginPromise;
  const shouldFinish = captured;
  const finalProgress = progress;
  const finalVelocity = velocity;
  reset();
  const id = pending ? await pending : null;
  if (shouldFinish && id !== null && runtime.transaction.value?.id === id) {
    runtime.updateInteractive(finalProgress, finalVelocity);
    await runtime.finishInteractive();
  }
}

async function cancel() {
  ending = true;
  const pending = beginPromise;
  const shouldCancel = captured;
  reset();
  const id = pending ? await pending : null;
  if (shouldCancel && id !== null && runtime.transaction.value?.id === id)
    await runtime.cancelInteractive();
}

onBeforeUnmount(() => void cancel());
</script>

<template>
  <component
    :is="as"
    ref="root"
    v-bind="passthroughAttrs"
    class="nvr-dismiss-gesture"
    @pointerdown="down"
    @pointermove="move"
    @pointerup="up"
    @pointercancel="cancel"
  >
    <slot />
  </component>
</template>
