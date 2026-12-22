<script setup lang="ts">
import { OriginGestureSurface } from "@sugarcoat.sh/butter";
import { price } from "../kit/data";
import { useStackNav } from "../kit/nav";
import { bag, paymentView } from "./checkout";

const { gestures, push } = useStackNav();
</script>

<template>
  <OriginGestureSurface as="main" class="app" :gestures="gestures">
    <header class="app-title">
      <small>{{ bag.count }} items</small>
      <h1>Bag</h1>
    </header>
    <div class="rows">
      <div v-for="line in bag.lines" :key="line.item.id" class="row">
        <span class="photo" :style="{ '--hue': line.item.hue }">
          <span class="photo-emoji">{{ line.item.emoji }}</span>
        </span>
        <span class="row-text">
          <strong>{{ line.item.name }}</strong>
          <small>Qty {{ line.quantity }}</small>
        </span>
        <span class="row-price">{{
          price(line.item.price * line.quantity)
        }}</span>
      </div>
    </div>
    <dl class="summary">
      <div>
        <dt>Subtotal</dt>
        <dd>{{ price(bag.subtotal) }}</dd>
      </div>
      <div>
        <dt>Service</dt>
        <dd>{{ price(bag.service) }}</dd>
      </div>
      <div class="is-total">
        <dt>Total</dt>
        <dd>{{ price(bag.total) }}</dd>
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
