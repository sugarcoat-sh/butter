<script setup lang="ts">
import {
  OriginGesture,
  back,
  gesture,
  slideRight,
  useOrigin,
  type OriginContext,
} from "@native-vue-router/core-v2";
import InstanceCard from "../components/InstanceCard.vue";
import { useDemoInstance } from "../lab-state";
import { fall } from "../motions";

const props = defineProps<{
  direction: "east" | "north";
  heading: string;
  accent: string;
  createdBy?: string;
}>();

const origin = useOrigin();
const identity = useDemoInstance(props.direction === "east" ? "East" : "North");
const goBack = (context: OriginContext) => {
  if (!context.canGoBack) return null;
  return back(props.direction === "north" ? fall : slideRight);
};

const returnGesture =
  props.direction === "east"
    ? gesture.from
        .left("clamp(24px, 8%, 64px)")
        .to.right()
        .navigate((context) => (context.canGoBack ? back() : null))
        .animate(slideRight)
    : gesture.to
        .down()
        .navigate((context) => (context.canGoBack ? back() : null))
        .animate(fall);

function backWithButton() {
  const action = goBack(origin.context.value);
  if (action) void origin.perform(action);
}
</script>

<template>
  <OriginGesture
    class="lab-page direction-result"
    :class="`direction-result--${direction}`"
    :style="{ '--result-accent': accent }"
    :gesture="returnGesture"
  >
    <div class="result-orbit" />
    <div class="eyebrow">Resolved from {{ direction }}</div>
    <h1>{{ heading }}</h1>
    <p>
      This component was created by <strong>{{ createdBy }}</strong
      >. Its own setup has now produced <strong>{{ identity.instance }}</strong
      >.
    </p>
    <InstanceCard
      label="Result instance"
      :instance="identity.instance"
      :status="identity.status.value"
    />
    <button
      class="primary-action"
      type="button"
      data-origin-gesture="ignore"
      @click="backWithButton"
    >
      Return to the retained direction instance
    </button>
    <div
      class="gesture-hint"
      :class="{ 'gesture-hint--back': direction === 'east' }"
    >
      <template v-if="direction === 'north'"
        >Swipe down to return <span>↓</span></template
      >
      <template v-else><span>←</span> Swipe from the left edge</template>
    </div>
    <div v-if="direction === 'east'" class="edge-marker edge-marker--left">
      back edge
    </div>
  </OriginGesture>
</template>
