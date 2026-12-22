<script setup lang="ts">
import { ref } from "vue";
import { OriginGesture, back, gesture, useOrigin } from "@sugarcoat.sh/butter";
import { closeSheet } from "./sheet";

const list = ref<HTMLElement | null>(null);

const dismiss = gesture.from
  .scrollEdge(list, "top")
  .to.down()
  .navigate(() => back())
  .animate(closeSheet);

const origin = useOrigin();
const close = () => origin.tryPerform(back(closeSheet));

const menu = [
  "Croissant",
  "Canelé",
  "Fraisier",
  "Brioche",
  "Tarte Tatin",
  "Baguette",
  "Madeleine",
  "Éclair",
  "Financier",
  "Palmier",
  "Kouign-amann",
  "Mille-feuille",
];
</script>

<template>
  <OriginGesture class="sheet" :gesture="dismiss">
    <div class="sheet-card">
      <div class="sheet-head">
        <strong>Menu</strong>
        <button type="button" @click="close">Done</button>
      </div>
      <ul ref="list" class="sheet-list">
        <li v-for="item in menu" :key="item">{{ item }}</li>
      </ul>
    </div>
  </OriginGesture>
</template>
