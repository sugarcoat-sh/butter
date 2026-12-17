<script setup lang="ts">
import { computed, ref, shallowRef, watch } from "vue";
import type {
  OriginOperationHandle,
  OriginScene,
  OriginSceneNode,
} from "@sugarcoat-sh/butter";
import { backAction, pushAction } from "../playground/transition";
import { detailView } from "../screens/views";

const props = defineProps<{ scene: OriginScene }>();

type Mode = "push" | "back";
const mode = ref<Mode>("push");
const progress = ref(0);
const error = ref("");
const handle = shallowRef<OriginOperationHandle | null>(null);
let starting: Promise<OriginOperationHandle | null> | null = null;

/** The screen currently at rest in front of the user. */
const front = computed<OriginSceneNode | undefined>(() =>
  props.scene.nodes.value
    .filter((node) => node.state === "active")
    .reduce<OriginSceneNode | undefined>(
      (top, node) => (!top || node.sequence > top.sequence ? node : top),
      undefined,
    ),
);
const canGoBack = computed(() => (front.value?.history.length ?? 0) > 0);

watch(canGoBack, (value) => {
  if (!value && !handle.value) mode.value = "push";
});

async function begin(): Promise<OriginOperationHandle | null> {
  const node = front.value;
  if (!node) return null;
  const depth = node.history.length + 1;
  const action =
    mode.value === "push"
      ? pushAction(detailView(depth - 1, depth))
      : backAction();
  try {
    error.value = "";
    return (handle.value = await props.scene.begin(node.key, action));
  } catch (reason) {
    error.value = reason instanceof Error ? reason.message : String(reason);
    return null;
  }
}

/** Start an operation on first input, then drive it manually. */
async function scrub(event: Event) {
  progress.value = Number((event.target as HTMLInputElement).value);
  starting ??= handle.value ? Promise.resolve(handle.value) : begin();
  const current = await starting;
  current?.update(progress.value, 0);
  if (!current) starting = null;
}

async function release(commit: boolean) {
  const current = await starting;
  starting = null;
  handle.value = null;
  progress.value = 0;
  await current?.finish({ commit });
}
</script>

<template>
  <div class="scrubber">
    <div class="scrubber-row">
      <div class="segmented" role="radiogroup" aria-label="Operation to scrub">
        <button
          type="button"
          role="radio"
          :aria-checked="mode === 'push'"
          :class="{ 'is-selected': mode === 'push' }"
          :disabled="!!handle"
          @click="mode = 'push'"
        >
          Push
        </button>
        <button
          type="button"
          role="radio"
          :aria-checked="mode === 'back'"
          :class="{ 'is-selected': mode === 'back' }"
          :disabled="!!handle || !canGoBack"
          @click="mode = 'back'"
        >
          Back
        </button>
      </div>
      <input
        class="scrubber-range"
        type="range"
        min="0"
        max="1"
        step="0.001"
        aria-label="Transition progress"
        :value="progress"
        @input="scrub"
      />
      <output class="scrubber-value">{{ Math.round(progress * 100) }}%</output>
    </div>
    <div class="scrubber-row">
      <button
        type="button"
        class="button"
        :disabled="!handle"
        @click="release(false)"
      >
        Cancel
      </button>
      <button
        type="button"
        class="button button--primary"
        :disabled="!handle"
        @click="release(true)"
      >
        Commit
      </button>
      <span class="scrubber-spacer" />
      <slot />
    </div>
    <p v-if="error" class="scrubber-error" role="alert">{{ error }}</p>
    <p v-else class="scrubber-hint">
      Drag the slider to scrub a push or back by hand. Controls apply live.
    </p>
  </div>
</template>
