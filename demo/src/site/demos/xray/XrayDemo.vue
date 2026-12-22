<script setup lang="ts">
import { computed, nextTick, onBeforeUnmount, ref, watch } from "vue";
import {
  OriginScene,
  createOriginScene,
  forward,
  slideLeft,
} from "@sugarcoat.sh/butter";
import Phone from "../../components/Phone.vue";
import { sleep } from "../../lib/inView";
import { detailView, homeView } from "../kit/views";

const scene = createOriginScene({ initial: homeView() });
const world = ref<HTMLElement | null>(null);
/*
 * flat → open → closing → flat. While closing, the 3D-enabling overrides stay
 * on so the layers can glide back down and the device can rotate back as one
 * motion; only once that has finished do the parked views hide again.
 */
type Mode = "flat" | "open" | "closing";
const CLOSE_MS = 1450;
const mode = ref<Mode>("flat");
const busy = ref(false);
let closing: ReturnType<typeof setTimeout> | undefined;

/* First time a node is seen, so the panel can show how long it's been alive. */
const born = new Map<string, number>();
const now = ref(Date.now());
const scrolls = ref<Record<string, number>>({});
const ticker = setInterval(() => {
  now.value = Date.now();
  // Read each retained view's own scroll offset straight from its DOM.
  const next: Record<string, number> = {};
  world.value?.querySelectorAll<HTMLElement>(".butter-node").forEach((node) => {
    const key = node.dataset.originNode;
    const scroller = node.firstElementChild as HTMLElement | null;
    if (key && scroller) next[key] = scroller.scrollTop;
  });
  scrolls.value = next;
}, 400);
onBeforeUnmount(() => {
  clearInterval(ticker);
  clearTimeout(closing);
});

const rows = computed(() =>
  scene.nodes.value.map((node) => {
    if (!born.has(node.key)) born.set(node.key, Date.now());
    const seconds = Math.max(
      0,
      Math.floor((now.value - born.get(node.key)!) / 1000),
    );
    return {
      key: node.key,
      name: node.view.name ?? "view",
      state: node.state,
      alive: `${Math.floor(seconds / 60)}:${String(seconds % 60).padStart(2, "0")}`,
      scroll: Math.round(scrolls.value[node.key] ?? 0),
    };
  }),
);

/*
 * Lift each mounted node to its own depth, oldest at the bottom. However deep
 * the history gets, the stack is never taller than three layers' worth:
 * layers just sit closer together. As they close up, fewer get labels, so
 * labels never collide (the bottom and top layers always keep theirs).
 *
 * Opening the X-ray lifts every layer from the phone together. A view pushed
 * while it's already open belongs on top from its first frame, so it slides
 * in across the top layer instead of rising up through the deck; only the
 * layers beneath it glide closer together to make room.
 */
const GAP = 96;
const SPAN = GAP * 2;
let lifted = new WeakSet<HTMLElement>();
async function layout() {
  await nextTick();
  const nodes = [
    ...(world.value?.querySelectorAll<HTMLElement>(".butter-node") ?? []),
  ];
  const open = mode.value === "open";
  const gap = Math.min(GAP, SPAN / Math.max(1, nodes.length - 1));
  const labelled = Math.max(1, Math.min(4, Math.floor(gap / 24)));
  const opening = open && !nodes.some((node) => lifted.has(node));
  nodes.forEach((node, index) => {
    const arriving = open && !opening && !lifted.has(node);
    if (arriving) node.style.transition = "none";
    node.style.translate = open ? `0 0 ${GAP + index * gap}px` : "";
    if (arriving) {
      void node.offsetWidth; // Commit the depth before transitions return.
      node.style.transition = "";
    }
    if (open) lifted.add(node);
    const label = index === 0 || index >= nodes.length - labelled;
    node.toggleAttribute("data-xr-label", open && label);
  });
  if (!open) lifted = new WeakSet();
}
watch([mode, () => scene.nodes.value.length], layout);

async function toggle() {
  if (busy.value) return;
  if (mode.value === "open") {
    mode.value = "closing";
    clearTimeout(closing);
    closing = setTimeout(() => {
      if (mode.value === "closing") mode.value = "flat";
    }, CLOSE_MS);
    return;
  }
  clearTimeout(closing);
  if (scene.nodes.value.length < 3) {
    // Give the X-ray something to show: push a couple of screens first.
    busy.value = true;
    for (const index of [0, 2, 1, 3]) {
      if (scene.nodes.value.length >= 3) break;
      // Skip pastries already in the stack, so it never shows the same twice.
      const view = detailView(index);
      if (scene.nodes.value.some((node) => node.view.key === view.key))
        continue;
      const active = scene.nodes.value.find((node) => node.state === "active");
      if (active)
        await scene
          .perform(active.key, forward(view, slideLeft))
          .catch(() => false);
      await sleep(250);
    }
    busy.value = false;
  }
  mode.value = "open";
}
</script>

<template>
  <div class="xr">
    <div
      class="xr-stage"
      :class="{ 'is-3d': mode !== 'flat', 'is-on': mode === 'open' }"
    >
      <Phone class="xr-phone">
        <div ref="world" class="xr-world">
          <OriginScene :scene="scene" />
        </div>
      </Phone>
    </div>

    <div class="xr-side">
      <button
        type="button"
        class="btn btn--butter xr-toggle"
        :disabled="busy"
        @click="toggle"
      >
        <svg
          width="18"
          height="18"
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          stroke-width="2"
          stroke-linejoin="round"
        >
          <path d="m12 3 9 5-9 5-9-5z" />
          <path d="m3 13 9 5 9-5" opacity="0.6" />
          <path d="m3 17.5 9 5 9-5" opacity="0.35" />
        </svg>
        {{ mode === "open" ? "Back to the phone" : "X-ray the stack" }}
      </button>
      <div class="xr-table-wrap">
        <table class="xr-table">
          <caption class="sr-only">
            Mounted views
          </caption>
          <thead>
            <tr>
              <th>view</th>
              <th>state</th>
              <th>alive</th>
              <th>scrollTop</th>
            </tr>
          </thead>
          <TransitionGroup tag="tbody" name="xr-row">
            <tr v-for="row in rows" :key="row.key" :data-state="row.state">
              <td>{{ row.name }}</td>
              <td>
                <span>{{ row.state }}</span>
              </td>
              <td>{{ row.alive }}</td>
              <td>{{ row.scroll }}px</td>
            </tr>
          </TransitionGroup>
        </table>
      </div>
      <p class="xr-note">
        Scroll a list, change a quantity, go a few screens deep, then come back.
        The numbers above are read live from each view's DOM.
      </p>
    </div>
  </div>
</template>

<style scoped>
.xr {
  display: grid;
  grid-template-columns: minmax(0, 1fr) minmax(0, 0.9fr);
  align-items: center;
  gap: 48px;
}

.xr-stage {
  display: grid;
  place-items: center;
  perspective: 2400px;
  perspective-origin: 50% 30%;
}

.xr-phone {
  --phone-h: 720px;
  transform-style: preserve-3d;
  transition:
    transform 1.1s var(--ease-out),
    background-color 0.6s;
}

.xr-world {
  width: 100%;
  height: 100%;
}

/* X-ray structure (on while open and while closing): every layer must
   preserve 3D, so the flattening clips come off and parked views show. */
.is-3d {
  pointer-events: none;
}

.is-3d .xr-phone :deep(.phone-screen),
.is-3d .xr-world,
.is-3d .xr-world :deep(.butter-scene) {
  overflow: visible !important;
  contain: none !important;
  isolation: auto !important;
  transform: none;
  transform-style: preserve-3d;
}

.is-3d .xr-world :deep(.butter-scene) {
  background: transparent;
}

.xr-phone :deep(.phone-status),
.xr-phone :deep(.phone-island),
.xr-phone :deep(.phone-home) {
  transition:
    opacity 0.5s,
    color 0.3s;
}

.is-3d .xr-phone :deep(.phone-home) {
  /* Blending needs an isolated group, which would flatten the 3D stack. */
  mix-blend-mode: normal;
}

.is-3d .xr-world :deep(.butter-node) {
  /* Parked views are hidden, not gone. X-ray shows them. */
  visibility: visible !important;
  content-visibility: visible !important;
  overflow: visible !important;
  /* Matches the screen's own corners, so landing flat is seamless. */
  border-radius: 47px;
  box-shadow:
    0 0 0 1.5px rgb(255 214 90 / 0),
    0 40px 80px rgb(0 0 0 / 0);
  transition:
    translate 1s var(--ease-out),
    box-shadow 0.6s;
}

.is-3d .xr-world :deep(.butter-node > *) {
  border-radius: 47px;
}

.is-3d .xr-world :deep(.butter-node)::after {
  content: attr(data-origin-view) "  ·  " attr(data-origin-state);
  position: absolute;
  right: -18px;
  bottom: 40px;
  padding: 8px 14px;
  border-radius: 12px;
  background: var(--butter);
  color: var(--ink);
  font-family: var(--mono);
  font-size: 20px;
  font-weight: 600;
  white-space: nowrap;
  box-shadow: 0 10px 30px rgb(0 0 0 / 0.4);
  opacity: 0;
  transform: translateX(100%);
  transition: opacity 0.35s;
}

/* Closing is staged: the layers settle onto each other first, then the
   device turns back to face you. */
.is-3d:not(.is-on) .xr-phone {
  transition: transform 1s 0.38s cubic-bezier(0.65, 0, 0.35, 1);
}

.is-3d:not(.is-on) .xr-world :deep(.butter-node) {
  transition:
    translate 0.7s cubic-bezier(0.65, 0, 0.35, 1),
    box-shadow 0.6s 0.5s;
}

/* X-ray look (only while open): tilt, outlines, labels. */
.is-on .xr-phone {
  transform: translate3d(0, 60px, 0) rotateX(56deg) rotateZ(-34deg) scale(0.62);
}

.is-on .xr-phone :deep(.phone-status),
.is-on .xr-phone :deep(.phone-island),
.is-on .xr-phone :deep(.phone-home) {
  opacity: 0;
}

.is-on .xr-world :deep(.butter-node) {
  box-shadow:
    0 0 0 1.5px rgb(255 214 90 / 0.7),
    0 40px 80px rgb(0 0 0 / 0.55);
}

/* When a push commits, Butter parks the old view and drops its exit pose at
   once. A parked view is normally invisible, so that's free; the X-ray shows
   it, so ease it back to rest instead of letting it jump. Only parked views
   ease: views mid-transition still follow the finger exactly. */
.is-on .xr-world :deep(.butter-node[data-origin-state="parked"]) {
  transition:
    translate 1s var(--ease-out),
    transform 0.6s var(--ease-out),
    opacity 0.6s var(--ease-out),
    box-shadow 0.6s;
}

.is-on .xr-world :deep(.butter-node[data-xr-label])::after {
  opacity: 1;
  transition: opacity 0.5s 0.5s;
}

.xr-side {
  display: flex;
  flex-direction: column;
  align-items: flex-start;
  gap: 26px;
}

.xr-toggle:disabled {
  opacity: 0.6;
  cursor: progress;
}

/* Deep histories scroll inside the table instead of stretching the section. */
.xr-table-wrap {
  width: 100%;
  max-height: 320px;
  overflow-y: auto;
  scrollbar-width: thin;
}

.xr-table {
  width: 100%;
  border-collapse: collapse;
  font-family: var(--mono);
  font-size: 13px;
}

.xr-table th {
  padding: 0 10px 10px 0;
  color: var(--cream-3);
  font-weight: 400;
  text-align: left;
}

.xr-table td {
  padding: 10px 10px 10px 0;
  border-top: 1px solid var(--line);
  color: var(--cream-2);
  font-variant-numeric: tabular-nums;
}

.xr-table td:first-child {
  color: var(--cream);
  font-family: var(--sans);
  font-weight: 600;
}

.xr-table td span {
  padding: 2px 8px;
  border-radius: 6px;
  background: rgb(255 255 255 / 0.05);
}

.xr-table tr[data-state="active"] td span {
  background: rgb(255 214 90 / 0.14);
  color: var(--butter);
}

.xr-table tr[data-state="transitioning"] td span {
  color: var(--toast);
}

.xr-note {
  color: var(--cream-3);
  font-size: 14px;
}

.xr-row-enter-from,
.xr-row-leave-to {
  opacity: 0;
}

.xr-row-enter-active,
.xr-row-leave-active {
  transition: opacity 0.3s;
}

@media (max-width: 1000px) {
  .xr {
    grid-template-columns: minmax(0, 1fr);
    justify-items: center;
  }

  .xr-side {
    align-items: center;
    width: min(520px, 100%);
  }
}

@media (prefers-reduced-motion: reduce) {
  .xr-phone,
  .xr-world :deep(.butter-node) {
    transition: none;
  }
}
</style>
