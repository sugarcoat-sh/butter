<script setup lang="ts">
import { NativeLink, useNativeRouter } from "@native-vue-router/core";
import AppHeader from "../components/AppHeader.vue";
import { setStoryEntryBlocked, storyEntryGuard } from "../guard-state";

const native = useNativeRouter();

function toggleStoryGuard() {
  setStoryEntryBlocked(!storyEntryGuard.blockEntry);
}
</script>

<template>
  <main class="screen screen--tabs">
    <AppHeader title="You" subtitle="Your space" large />
    <section class="profile-card">
      <div class="profile-avatar">HV</div>
      <h2>Harvey</h2>
      <p>@harvmaster · Sydney</p>
      <div class="profile-stats">
        <div><strong>28</strong><span>Friends</span></div>
        <div><strong>164</strong><span>Moments</span></div>
        <div><strong>12</strong><span>Groups</span></div>
      </div>
    </section>
    <section class="settings-list">
      <a
        href="/profile/runtime-lab"
        @click.prevent="native.sibling('/profile/runtime-lab')"
        ><span>⌁</span><strong>Runtime stress lab</strong><i>›</i></a
      >
      <button
        type="button"
        aria-label="Block Stories re-entry"
        :aria-pressed="storyEntryGuard.blockEntry"
        @click="toggleStoryGuard"
      >
        <span>⌽</span><strong>Block cached Stories re-entry</strong
        ><i data-testid="story-guard-status">{{
          storyEntryGuard.blockEntry ? storyEntryGuard.status : "Off"
        }}</i>
      </button>
      <NativeLink to="/settings"
        ><span>⚙︎</span><strong>Navigation lab</strong><i>›</i></NativeLink
      >
      <NativeLink to="/profile/vue-lab/alpha?mode=manual#route-state"
        ><span>Vue</span><strong>Vue compatibility lab</strong
        ><i>›</i></NativeLink
      >
      <a href="https://github.com" target="_blank" rel="noreferrer"
        ><span>⌘</span><strong>Project source</strong><i>↗</i></a
      >
      <button type="button">
        <span>◐</span><strong>Appearance</strong><i>System</i>
      </button>
    </section>
  </main>
</template>
