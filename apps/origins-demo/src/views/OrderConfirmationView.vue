<script setup lang="ts">
import {
  OriginGesture,
  back,
  gesture,
  slideRight,
  useOrigin,
} from "@native-vue-router/core-v2";
import InstanceCard from "../components/InstanceCard.vue";
import { useDemoInstance } from "../lab-state";

defineProps<{
  orderReference: string;
  replacedInstance: string;
}>();

const origin = useOrigin();
const identity = useDemoInstance("Confirmation");

const returnGesture = gesture.from
  .left("clamp(24px, 8%, 64px)")
  .to.right()
  .navigate((context) => (context.canGoBack ? back() : null))
  .animate(slideRight);

function returnToLabs() {
  if (origin.context.value.canGoBack) void origin.perform(back(slideRight));
}
</script>

<template>
  <OriginGesture
    class="checkout-view confirmation-view"
    :gesture="returnGesture"
  >
    <section class="confirmation-card">
      <div class="confirmation-mark" aria-hidden="true">✓</div>
      <div class="eyebrow">Payment complete</div>
      <h1>Order confirmed.</h1>
      <p>
        The Payment Details node <code>{{ replacedInstance }}</code> has been
        removed. Back now resolves the retained Hub instance directly.
      </p>
      <dl>
        <div>
          <dt>Order</dt>
          <dd>{{ orderReference }}</dd>
        </div>
        <div>
          <dt>History depth</dt>
          <dd>{{ origin.context.value.history.length }}</dd>
        </div>
        <div>
          <dt>Previous view</dt>
          <dd>{{ origin.context.value.previous?.name ?? "None" }}</dd>
        </div>
      </dl>
      <InstanceCard
        label="Confirmation instance"
        :instance="identity.instance"
        :status="identity.status.value"
      />
      <button
        class="confirmation-action"
        type="button"
        data-origin-gesture="ignore"
        @click="returnToLabs"
      >
        Back to labs
      </button>
      <small>Try the left-edge back gesture too.</small>
    </section>
  </OriginGesture>
</template>
