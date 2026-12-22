<script setup lang="ts">
import { ref } from "vue";
import {
  OriginGesture,
  forward,
  gesture,
  originView,
  slideLeft,
  useOrigin,
} from "@sugarcoat.sh/butter";
import ProfileView from "./ProfileView.vue";

const name = ref("");
const profile = () => originView(ProfileView, { name: name.value || "you" });

// Tap: open the profile with an animation.
const origin = useOrigin();
const openProfile = () => origin.tryPerform(forward(profile(), slideLeft));

// Swipe: the same destination and animation, driven by the finger.
const swipe = gesture.to
  .left()
  .navigate(() => forward(profile()))
  .animate(slideLeft);
</script>

<template>
  <OriginGesture class="screen" :gesture="swipe">
    <h1>Home</h1>
    <label>Your name <input v-model="name" /></label>
    <button type="button" @click="openProfile">Open profile</button>
  </OriginGesture>
</template>
