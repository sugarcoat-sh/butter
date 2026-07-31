<script setup lang="ts">
import { ref } from "vue";
import {
  OriginGestureSurface,
  back,
  gesture,
  originView,
  replace,
  slideLeft,
  slideRight,
  useOrigin,
} from "@native-vue-router/core-v2";
import InstanceCard from "../components/InstanceCard.vue";
import { useDemoInstance } from "../lab-state";
import OrderConfirmationView from "./OrderConfirmationView.vue";

const origin = useOrigin();
const identity = useDemoInstance("Payment");
const cardholder = ref("Ada Lovelace");
const lastFour = ref("4242");
const processing = ref(false);

function confirmationView() {
  return originView(
    OrderConfirmationView,
    {
      orderReference: `NVO-${Math.floor(Date.now() / 1000)
        .toString()
        .slice(-6)}`,
      replacedInstance: identity.instance,
    },
    { key: "order-confirmation", name: "Order Confirmation" },
  );
}

const confirmGesture = gesture.to
  .left()
  .navigate(() => replace(confirmationView()))
  .animate(slideLeft);

const backGesture = gesture.from
  .left("clamp(24px, 8%, 64px)")
  .to.right()
  .navigate((context) => (context.canGoBack ? back() : null))
  .animate(slideRight);

const gestures = [confirmGesture, backGesture] as const;

function returnToLabs() {
  if (origin.context.value.canGoBack) void origin.perform(back(slideRight));
}

async function pay() {
  if (processing.value) return;
  processing.value = true;

  // `replace` is one atomic scene operation. Payment Details stays mounted
  // throughout the animation and is removed only after the commit completes.
  await origin.perform(replace(confirmationView(), slideLeft));
}
</script>

<template>
  <OriginGestureSurface
    as="main"
    class="checkout-view payment-view"
    :gestures="gestures"
  >
    <header class="checkout-toolbar">
      <button
        type="button"
        data-origin-gesture="ignore"
        aria-label="Return to labs"
        @click="returnToLabs"
      >
        ←
      </button>
      <span>Secure checkout</span>
      <span class="checkout-step">Step 2 of 2</span>
    </header>

    <section class="checkout-layout">
      <div class="checkout-copy">
        <div class="eyebrow">Replace-history lab</div>
        <h1>Payment details</h1>
        <p>
          Completing this mock payment replaces this mounted entry. The
          confirmation page will point straight back to the Hub.
        </p>
        <InstanceCard
          label="Payment instance"
          :instance="identity.instance"
          :status="identity.status.value"
        />
      </div>

      <form class="payment-card" @submit.prevent="pay">
        <div class="order-line">
          <span>Origin Pro</span>
          <strong>$48.00</strong>
        </div>

        <label>
          Cardholder
          <input
            v-model="cardholder"
            data-origin-gesture="ignore"
            autocomplete="cc-name"
          />
        </label>
        <label>
          Card number
          <span class="card-number">
            <b>•••• •••• ••••</b>
            <input
              v-model="lastFour"
              data-origin-gesture="ignore"
              inputmode="numeric"
              maxlength="4"
              autocomplete="cc-number"
            />
          </span>
        </label>
        <div class="payment-row">
          <label>
            Expiry
            <input
              data-origin-gesture="ignore"
              value="08 / 29"
              autocomplete="cc-exp"
            />
          </label>
          <label>
            CVC
            <input
              data-origin-gesture="ignore"
              value="123"
              maxlength="4"
              autocomplete="cc-csc"
            />
          </label>
        </div>

        <button
          class="pay-button"
          type="submit"
          data-origin-gesture="ignore"
          :disabled="processing"
        >
          {{ processing ? "Confirming…" : "Pay $48.00" }}
        </button>
        <small>Or swipe left anywhere outside the form controls.</small>
      </form>
    </section>
  </OriginGestureSurface>
</template>
