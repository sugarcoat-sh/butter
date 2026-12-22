<script setup lang="ts">
/*
 * The usual way: a router-style stack with a CSS <Transition>. It plays a
 * fixed animation, cannot be dragged or caught, and unmounts the screen it
 * leaves, so scroll position and local state are gone on the way back.
 */
import { computed, ref } from "vue";
import DetailContent from "../kit/DetailContent.vue";
import HomeContent from "../kit/HomeContent.vue";

type Entry =
  { id: number; kind: "home" } | { id: number; kind: "detail"; index: number };

let ids = 0;
const stack = ref<Entry[]>([{ id: ids++, kind: "home" }]);
const top = computed(() => stack.value.at(-1)!);
const direction = ref<"push" | "pop">("push");

function open(index: number) {
  direction.value = "push";
  stack.value = [...stack.value, { id: ids++, kind: "detail", index }];
}

function pop() {
  if (stack.value.length < 2) return;
  direction.value = "pop";
  stack.value = stack.value.slice(0, -1);
}

// Show a nudge when someone tries to drag, which this stack cannot do.
const nope = ref(false);
let start: { x: number; y: number } | undefined;
let timer: ReturnType<typeof setTimeout> | undefined;
function down(event: PointerEvent) {
  start = { x: event.clientX, y: event.clientY };
}
function move(event: PointerEvent) {
  if (!start) return;
  const dx = Math.abs(event.clientX - start.x);
  const dy = Math.abs(event.clientY - start.y);
  if (dx > 18 && dx > dy * 1.3) {
    start = undefined;
    nope.value = true;
    clearTimeout(timer);
    timer = setTimeout(() => (nope.value = false), 1800);
  }
}
const up = () => (start = undefined);
</script>

<template>
  <div
    class="plain"
    :class="`is-${direction}`"
    @pointerdown="down"
    @pointermove="move"
    @pointerup="up"
    @pointercancel="up"
  >
    <Transition :name="`plain-${direction}`">
      <main v-if="top.kind === 'home'" :key="top.id" class="app plain-screen">
        <HomeContent @open="open" />
      </main>
      <main v-else :key="top.id" class="app app--detail plain-screen">
        <DetailContent
          :index="top.index"
          :can-go-back="true"
          @open="open"
          @back="pop"
        >
          <p class="hint">Use the back button. Dragging does nothing.</p>
        </DetailContent>
      </main>
    </Transition>
    <div class="plain-nope" :class="{ 'is-on': nope }" aria-live="polite">
      <span v-if="nope">A CSS transition can't be grabbed.</span>
    </div>
  </div>
</template>

<style scoped>
.plain {
  position: relative;
  width: 100%;
  height: 100%;
  overflow: hidden;
  background: #000;
}

.plain-screen {
  position: absolute;
  inset: 0;
}

/* A typical router transition: fixed duration, fixed curve. */
.plain-push-enter-active,
.plain-push-leave-active,
.plain-pop-enter-active,
.plain-pop-leave-active {
  transition:
    transform 350ms ease-in-out,
    opacity 350ms ease-in-out;
}

.plain-push-enter-from {
  transform: translateX(100%);
  z-index: 2;
}
.plain-push-enter-active {
  z-index: 2;
}
.plain-push-leave-to {
  transform: translateX(-24%);
  opacity: 0.8;
}

.plain-pop-enter-from {
  transform: translateX(-24%);
  opacity: 0.8;
}
.plain-pop-leave-active {
  z-index: 2;
}
.plain-pop-leave-to {
  transform: translateX(100%);
}

.plain-nope {
  position: absolute;
  right: 16px;
  bottom: 44px;
  left: 16px;
  z-index: 5;
  display: flex;
  justify-content: center;
  pointer-events: none;
}

.plain-nope span {
  padding: 10px 16px;
  border-radius: 14px;
  background: rgb(28 23 18 / 0.92);
  color: #fff;
  font-family: var(--sans);
  font-size: 14px;
  font-weight: 500;
  box-shadow: 0 12px 30px rgb(0 0 0 / 0.3);
  animation: nope 0.5s var(--spring);
}

@keyframes nope {
  0% {
    opacity: 0;
    transform: translateY(12px) scale(0.9);
  }
  60% {
    transform: translateX(-6px);
  }
  80% {
    transform: translateX(4px);
  }
}
</style>
