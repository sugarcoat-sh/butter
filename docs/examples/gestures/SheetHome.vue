<script setup lang="ts">
import { forward, originView, useOrigin } from "@sugarcoat.sh/butter";
import SheetView from "./SheetView.vue";
import { openSheet } from "./sheet";

const origin = useOrigin();
const open = () => origin.tryPerform(forward(originView(SheetView), openSheet));
</script>

<template>
  <div class="screen">
    <h1>Bakery</h1>
    <button type="button" @click="open">See the menu</button>
  </div>
</template>
