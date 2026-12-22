<script setup lang="ts">
import {
  computed,
  nextTick,
  onBeforeUnmount,
  onMounted,
  provide,
  ref,
  shallowRef,
  watch,
} from "vue";
import {
  OriginScene,
  anyOf,
  back,
  createOriginScene,
  forward,
  gesture,
  progress,
  slideLeft,
  slideRight,
  velocity,
} from "@sugarcoat.sh/butter";
import Phone from "../../components/Phone.vue";
import { tokenize } from "../../lib/highlight";
import { useInView } from "../../lib/inView";
import { createGhost, type Ghost } from "../kit/ghost";
import { haptic, stackNavKey } from "../kit/nav";
import { detailView, homeView } from "../kit/views";

const EDGE = 0.14;
const COMMIT = 0.35;

const armed = ref(false);

/* The exact gesture the steps describe, installed on every screen below. */
const swipeBack = gesture.from
  .left(`${EDGE * 100}%`)
  .to.right()
  .complete(anyOf(progress(COMMIT * 100), velocity(60)))
  .onArm(() => {
    armed.value = true;
    haptic(6);
  })
  .onDisarm(() => (armed.value = false))
  .onCommit(() => (armed.value = false))
  .onCancel(() => (armed.value = false))
  .navigate(({ canGoBack }) => (canGoBack ? back() : null))
  .animate(slideRight);
provide(stackNavKey, { backGesture: swipeBack });

const scene = createOriginScene({ initial: homeView() });
const activeKey = () =>
  scene.nodes.value.find((node) => node.state === "active")?.key;

async function openDetail(animate: boolean) {
  const key = activeKey();
  if (!key) return;
  try {
    const handle = await scene.begin(key, forward(detailView(0), slideLeft));
    await handle.finish({ commit: true, animate });
  } catch {
    // Busy: someone is already driving.
  }
}

const steps = [
  {
    id: "from",
    code: `  .from.left("14%")`,
    title: "Where it may begin",
    body: "Pointer-down is only admitted in the left 14% of this screen. Lengths can be pixels, percentages, calc() or clamp(), measured against the gesture host, not the window.",
  },
  {
    id: "to",
    code: "  .to.right()",
    title: "Which way it travels",
    body: "Nothing is captured on the first pixel. The recognizer waits until rightward motion crosses a threshold and clearly dominates the vertical, so scrolling stays scrolling.",
  },
  {
    id: "complete",
    code: "  .complete(anyOf(progress(35), velocity(60)))",
    title: "When a release commits",
    body: "Past 35% of the width, or flicked faster than 60% of the width per second. The decision is made synchronously at pointer-up, then the spring takes over.",
  },
  {
    id: "arm",
    code: "  .onArm(() => haptic())",
    title: "Feedback while you drag",
    body: "onArm and onDisarm fire as the gesture crosses its commit rule in either direction, inside the pointer event, where platforms allow haptics.",
  },
  {
    id: "navigate",
    code: "  .navigate(({ canGoBack }) => (canGoBack ? back() : null))",
    title: "What it opens",
    body: "Back has no target recipe. It reveals the exact instance that's still mounted underneath. Returning null declines, so on the first screen this gesture simply does nothing.",
  },
  {
    id: "animate",
    code: "  .animate(slideRight);",
    title: "How it looks",
    body: "Any choreography: a pure function from progress to transform and opacity for the source, the target and their shared frame. The same function runs under the finger and through the spring.",
  },
] as const;
type StepId = (typeof steps)[number]["id"];

const active = ref<StepId>("from");
const touched = ref(false);
const root = ref<HTMLElement | null>(null);
const screen = ref<HTMLElement | null>(null);
const inView = useInView(root, "-20% 0px");

/* Auto-advance until the visitor picks a step or touches the phone. */
let timer: ReturnType<typeof setInterval> | undefined;
watch(
  [inView, touched],
  ([visible, isTouched]) => {
    clearInterval(timer);
    if (!visible || isTouched) return;
    timer = setInterval(() => {
      const index = steps.findIndex((step) => step.id === active.value);
      active.value = steps[(index + 1) % steps.length]!.id;
    }, 3800);
  },
  { immediate: true },
);

function choose(id: StepId) {
  touched.value = true;
  active.value = id;
}

/* The animate step plays a real (cancelled) back peek. */
const ghost = shallowRef<Ghost>();
/* Only a peek: however it ends, the page springs home. */
const endPeek = () => ghost.value?.stop({ commit: false });
watch(active, async (id) => {
  endPeek();
  ghost.value = undefined;
  if (id !== "animate" || scene.operations.value.length) return;
  const current = scene.nodes.value.find((node) => node.state === "active");
  if (!current?.previousNodeKey) return;
  const peek = createGhost({ scene, screen: () => screen.value });
  ghost.value = peek;
  await peek.drag(back(slideRight), {
    from: { x: 0.07, y: 0.55 },
    direction: 1,
    keyframes: [
      { at: 0, progress: 0 },
      { at: 700, progress: 0.3 },
      { at: 1000, progress: 0.32 },
      { at: 1500, progress: 0.02 },
      { at: 1600, progress: 0 },
    ],
  });
});
const finger = computed(() => ghost.value?.finger);

function grab() {
  touched.value = true;
  endPeek();
}

/* Live readout. */
const live = computed(() => scene.operations.value.at(-1));
const liveProgress = computed(() => live.value?.progress ?? 0);
const dragging = computed(() => live.value?.phase === "interactive");
/* Only once back has fully returned home: never mid-transition. */
const atHome = computed(
  () => scene.nodes.value.length === 1 && scene.operations.value.length === 0,
);
const history = computed(() =>
  scene.nodes.value.map((node) => ({
    key: node.key,
    name: node.view.name,
    state: node.state,
  })),
);

onMounted(async () => {
  await nextTick();
  await openDetail(false);
});
onBeforeUnmount(() => {
  clearInterval(timer);
  endPeek();
});
</script>

<template>
  <div ref="root" class="anatomy">
    <div class="anatomy-code">
      <div class="anatomy-code-head">
        <span class="dot" /><span class="dot" /><span class="dot" />
        <span>DetailScreen.vue</span>
      </div>
      <div class="anatomy-line is-static">
        <span
          v-for="(t, i) in tokenize('const swipeBack = gesture')"
          :key="i"
          :class="`t-${t.kind}`"
          >{{ t.text }}</span
        >
      </div>
      <div
        v-for="step in steps"
        :key="step.id"
        class="anatomy-step"
        :class="{ 'is-active': active === step.id }"
      >
        <button
          type="button"
          class="anatomy-line"
          :aria-expanded="active === step.id"
          @click="choose(step.id)"
        >
          <span
            v-for="(t, i) in tokenize(step.code)"
            :key="i"
            :class="`t-${t.kind}`"
            >{{ t.text }}</span
          >
        </button>
        <div class="anatomy-note">
          <div>
            <strong>{{ step.title }}</strong>
            <p>{{ step.body }}</p>
          </div>
        </div>
      </div>
    </div>

    <div class="anatomy-stage">
      <div class="anatomy-phone" @pointerdown.capture="grab">
        <Phone>
          <div ref="screen" class="anatomy-screen">
            <OriginScene :scene="scene" />
          </div>
          <template #overlay>
            <div class="ov" :data-step="active" aria-hidden="true">
              <div class="ov-edge" :style="{ width: `${EDGE * 100}%` }">
                <span>14%</span>
              </div>
              <svg class="ov-arrow" viewBox="0 0 200 40">
                <path d="M6 20h180m-14-12 14 12-14 12" />
              </svg>
              <div class="ov-threshold" :style="{ left: `${COMMIT * 100}%` }">
                <span>progress(35)</span>
              </div>
              <div
                class="ov-progress"
                :class="{ 'is-on': dragging, 'is-armed': armed }"
                :style="{ transform: `translateX(${liveProgress * 100}cqw)` }"
              />
              <div
                class="ov-armed"
                :class="{ 'is-on': armed || active === 'arm' }"
              >
                {{ armed ? "Release to go back" : "onArm()" }}
              </div>
              <div class="ov-history">
                <span
                  v-for="(node, index) in history"
                  :key="node.key"
                  :data-state="node.state"
                >
                  <i v-if="index">‹</i>{{ node.name }}
                </span>
              </div>
              <div v-if="active === 'animate'" class="ov-label">slideRight</div>
            </div>
            <div
              v-if="finger"
              class="finger"
              :class="{
                'is-visible': finger.visible,
                'is-pressed': finger.pressed,
              }"
              :style="{
                transform: `translate3d(${finger.x}px, ${finger.y}px, 0)`,
              }"
            >
              <i />
            </div>
          </template>
        </Phone>
      </div>

      <div class="readout">
        <div class="readout-bar">
          <i
            :class="{ 'is-armed': armed }"
            :style="{ transform: `scaleX(${liveProgress})` }"
          />
          <b :style="{ left: `${COMMIT * 100}%` }" />
        </div>
        <div class="readout-row">
          <span>{{
            dragging
              ? armed
                ? "armed — let go"
                : "dragging"
              : "drag from the left edge"
          }}</span>
          <span class="readout-num">{{ Math.round(liveProgress * 100) }}%</span>
        </div>
        <!-- Always laid out, so showing it never shifts the page. -->
        <button
          type="button"
          class="readout-reset"
          :class="{ 'is-shown': atHome }"
          :tabindex="atHome ? 0 : -1"
          :aria-hidden="!atHome"
          @click="openDetail(true)"
        >
          Open a pastry again
        </button>
      </div>
    </div>
  </div>
</template>

<style scoped>
.anatomy {
  display: grid;
  grid-template-columns: minmax(0, 1.2fr) minmax(0, 1fr);
  align-items: center;
  gap: 64px;
}

/* Annotated code ----------------------------------------------------------- */

.anatomy-code {
  overflow: hidden;
  border: 1px solid var(--line);
  border-radius: 22px;
  background: linear-gradient(180deg, #17130e, #110e0a);
  font-family: var(--mono);
  font-size: 14px;
  box-shadow: 0 40px 80px -40px rgb(0 0 0 / 0.9);
}

.anatomy-code-head {
  display: flex;
  align-items: center;
  gap: 6px;
  height: 44px;
  padding: 0 16px;
  border-bottom: 1px solid var(--line);
  color: var(--cream-3);
  font-size: 12px;
}

.anatomy-code-head span:last-child {
  margin-left: 10px;
}

.dot {
  width: 10px;
  height: 10px;
  border-radius: 50%;
  background: var(--ink-4);
}

.anatomy-line {
  display: block;
  width: 100%;
  padding: 8px 22px;
  overflow-x: auto;
  border: 0;
  border-left: 2px solid transparent;
  background: transparent;
  font: inherit;
  line-height: 1.6;
  text-align: left;
  white-space: pre;
  cursor: pointer;
  transition:
    background-color 0.25s,
    border-color 0.25s,
    opacity 0.25s;
}

.anatomy-line.is-static {
  padding-top: 18px;
  cursor: default;
}

.anatomy-step .anatomy-line {
  opacity: 0.55;
}

.anatomy-step .anatomy-line:hover {
  opacity: 0.85;
}

.anatomy-step.is-active .anatomy-line {
  border-left-color: var(--butter);
  background: rgb(255 214 90 / 0.07);
  opacity: 1;
}

.anatomy-step:last-child {
  padding-bottom: 14px;
}

.anatomy-note {
  display: grid;
  grid-template-rows: 0fr;
  transition: grid-template-rows 0.5s var(--ease-out);
}

.anatomy-note > div {
  overflow: hidden;
  padding: 0 24px 0 46px;
  font-family: var(--sans);
}

.is-active .anatomy-note {
  grid-template-rows: 1fr;
}

.anatomy-note strong {
  display: block;
  padding-top: 10px;
  color: var(--butter);
  font-family: var(--display);
  font-size: 26px;
  font-weight: 400;
}

.anatomy-note p {
  padding: 4px 0 16px;
  color: var(--cream-2);
  font-size: 15px;
  line-height: 1.6;
}

.t-keyword {
  color: #ff9b6b;
}
.t-string {
  color: #b8e08a;
}
.t-number {
  color: #ffb86b;
}
.t-function {
  color: var(--butter);
}
.t-property {
  color: #9ecbff;
}
.t-type {
  color: #f6c3ff;
}
.t-punct {
  color: rgb(246 239 226 / 0.55);
}
.t-plain {
  color: var(--cream);
}

/* Stage -------------------------------------------------------------------- */

.anatomy-stage {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 22px;
}

.anatomy-screen {
  width: 100%;
  height: 100%;
}

.ov {
  position: absolute;
  inset: 0;
  z-index: 55;
  container-type: inline-size;
  pointer-events: none;
  font-family: var(--mono);
  font-size: 11px;
}

.ov > * {
  opacity: 0;
  transition:
    opacity 0.4s,
    transform 0.4s var(--ease-out);
}

.ov-edge {
  position: absolute;
  top: 0;
  bottom: 0;
  left: 0;
  border-right: 1.5px dashed var(--butter);
  background: repeating-linear-gradient(
    -45deg,
    rgb(255 214 90 / 0.32) 0 6px,
    rgb(255 214 90 / 0.12) 6px 12px
  );
}

.ov-edge span {
  position: absolute;
  top: 50%;
  left: 100%;
  margin-left: 8px;
  padding: 3px 7px;
  border-radius: 6px;
  background: var(--butter);
  color: var(--ink);
  font-weight: 600;
}

[data-step="from"] .ov-edge {
  opacity: 1;
  animation: breathe 1.6s ease-in-out infinite;
}

@keyframes breathe {
  50% {
    opacity: 0.6;
  }
}

.ov-arrow {
  position: absolute;
  top: calc(50% - 20px);
  left: 8%;
  width: 60%;
  fill: none;
  stroke: var(--butter);
  stroke-width: 3;
  stroke-linecap: round;
  stroke-linejoin: round;
  filter: drop-shadow(0 2px 6px rgb(0 0 0 / 0.4));
}

[data-step="to"] .ov-arrow {
  opacity: 1;
  animation: sweep 1.6s var(--ease-out) infinite;
}

@keyframes sweep {
  from {
    transform: translateX(-30%);
    opacity: 0;
  }
  30% {
    opacity: 1;
  }
  to {
    transform: translateX(30%);
    opacity: 0;
  }
}

.ov-threshold {
  position: absolute;
  top: 0;
  bottom: 0;
  border-left: 1.5px dashed var(--butter);
}

.ov-threshold span {
  position: absolute;
  top: 64px;
  left: 6px;
  padding: 3px 7px;
  border-radius: 6px;
  background: var(--butter);
  color: var(--ink);
  font-weight: 600;
  white-space: nowrap;
}

[data-step="complete"] .ov-threshold,
.ov:has(.ov-progress.is-on) .ov-threshold {
  opacity: 1;
}

.ov-progress {
  position: absolute;
  top: 0;
  bottom: 0;
  left: 0;
  width: 2px;
  background: var(--cream);
  box-shadow: 0 0 12px rgb(255 255 255 / 0.7);
  transition: background-color 0.15s;
}

.ov .ov-progress.is-on {
  opacity: 1;
  transition: none;
}

.ov-progress.is-armed {
  background: var(--mint);
  box-shadow: 0 0 14px var(--mint);
}

.ov-armed {
  position: absolute;
  top: 64px;
  right: 16px;
  padding: 6px 12px;
  border-radius: 99px;
  background: var(--mint);
  color: var(--ink);
  font-family: var(--sans);
  font-size: 13px;
  font-weight: 600;
  transform: translateY(-8px) scale(0.9);
}

.ov .ov-armed.is-on {
  opacity: 1;
  transform: none;
}

.ov-history {
  position: absolute;
  right: 12px;
  bottom: 34px;
  left: 12px;
  display: flex;
  flex-wrap: wrap;
  justify-content: center;
  gap: 4px;
}

.ov-history span {
  padding: 5px 10px;
  border-radius: 99px;
  background: rgb(28 23 18 / 0.82);
  color: rgb(255 255 255 / 0.6);
  backdrop-filter: blur(8px);
}

.ov-history span[data-state="active"],
.ov-history span[data-state="transitioning"] {
  background: var(--butter);
  color: var(--ink);
}

.ov-history i {
  margin-right: 6px;
  font-style: normal;
  opacity: 0.6;
}

[data-step="navigate"] .ov-history {
  opacity: 1;
}

.ov-label {
  position: absolute;
  top: 64px;
  left: 50%;
  padding: 4px 10px;
  border-radius: 6px;
  background: var(--butter);
  color: var(--ink);
  font-weight: 600;
  transform: translateX(-50%);
}

[data-step="animate"] .ov-label {
  opacity: 1;
}

/* Ghost finger (same look as the hero). */
.finger {
  position: absolute;
  top: 0;
  left: 0;
  z-index: 60;
  pointer-events: none;
}

.finger i {
  position: absolute;
  top: -22px;
  left: -22px;
  width: 44px;
  height: 44px;
  border: 2px solid rgb(255 255 255 / 0.9);
  border-radius: 50%;
  background: rgb(255 255 255 / 0.28);
  box-shadow: 0 0 0 6px rgb(255 214 90 / 0.18);
  opacity: 0;
  transform: scale(1.5);
  transition:
    opacity 0.25s,
    transform 0.3s var(--ease-out);
}

.finger.is-visible i {
  opacity: 1;
  transform: scale(1.1);
}

.finger.is-visible.is-pressed i {
  transform: scale(0.86);
}

/* Readout ------------------------------------------------------------------ */

.readout {
  display: flex;
  flex-direction: column;
  gap: 10px;
  width: min(340px, 100%);
  font-family: var(--mono);
  font-size: 12px;
}

.readout-bar {
  position: relative;
  height: 6px;
  overflow: visible;
  border-radius: 3px;
  background: rgb(255 255 255 / 0.08);
}

.readout-bar i {
  position: absolute;
  inset: 0;
  border-radius: 3px;
  background: var(--butter);
  transform-origin: left;
}

.readout-bar i.is-armed {
  background: var(--mint);
}

.readout-bar b {
  position: absolute;
  top: -5px;
  width: 2px;
  height: 16px;
  border-radius: 1px;
  background: var(--cream-2);
}

.readout-row {
  display: flex;
  justify-content: space-between;
  color: var(--cream-3);
}

.readout-num {
  color: var(--cream);
  font-variant-numeric: tabular-nums;
}

.readout-reset {
  align-self: center;
  margin-top: 6px;
  padding: 8px 16px;
  border: 1px solid var(--line-strong);
  border-radius: 99px;
  background: transparent;
  color: var(--cream);
  font-family: var(--sans);
  font-size: 14px;
  cursor: pointer;
  opacity: 0;
  visibility: hidden;
  transform: translateY(-4px);
  transition:
    opacity 0.3s,
    transform 0.4s var(--ease-out),
    visibility 0s 0.3s;
}

.readout-reset.is-shown {
  opacity: 1;
  visibility: visible;
  transform: none;
  transition:
    opacity 0.3s 0.15s,
    transform 0.4s 0.15s var(--ease-out),
    visibility 0s;
}

@media (max-width: 1000px) {
  .anatomy {
    grid-template-columns: minmax(0, 1fr);
  }

  .anatomy-stage {
    order: -1;
  }
}

@media (prefers-reduced-motion: reduce) {
  .ov * {
    animation: none !important;
  }
}
</style>
