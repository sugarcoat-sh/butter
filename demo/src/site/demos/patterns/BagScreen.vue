<script setup lang="ts">
import { OriginGestureSurface } from "@sugarcoat.sh/butter";
import { pastries, price } from "../kit/data";
import { useStackNav } from "../kit/nav";
import { TOTAL, bag, paymentView } from "./checkout";

const { gestures, push } = useStackNav();
</script>

<template>
  <OriginGestureSurface as="main" class="app" :gestures="gestures">
    <header class="app-title">
      <small>3 items</small>
      <h1>Bag</h1>
    </header>
    <div class="rows">
      <div v-for="line in bag" :key="line.id" class="row">
        <span class="photo" :style="{ '--hue': pastries[line.id]!.hue }">
          <span class="photo-emoji">{{ pastries[line.id]!.emoji }}</span>
        </span>
        <span class="row-text">
          <strong>{{ pastries[line.id]!.name }}</strong>
          <small>Qty {{ line.quantity }}</small>
        </span>
        <span class="row-price">{{
          price(pastries[line.id]!.price * line.quantity)
        }}</span>
      </div>
    </div>
    <dl class="summary">
      <div>
        <dt>Subtotal</dt>
        <dd>$13.70</dd>
      </div>
      <div>
        <dt>Service</dt>
        <dd>$0.80</dd>
      </div>
      <div class="is-total">
        <dt>Total</dt>
        <dd>{{ TOTAL }}</dd>
      </div>
    </dl>
    <div class="checkout-actions">
      <button
        type="button"
        class="cta cta--accent"
        @click="push(paymentView())"
      >
        Checkout
      </button>
    </div>
  </OriginGestureSurface>
</template>
