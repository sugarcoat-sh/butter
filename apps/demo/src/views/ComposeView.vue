<script setup lang="ts">
import { computed, ref } from "vue";
import { NativeSheet, useNativeRouter } from "@native-vue-router/core";
import AppAvatar from "../components/AppAvatar.vue";
import { useDemoStore } from "../data";

const native = useNativeRouter();
const store = useDemoStore();
const query = ref("");
const sheetBreakpoint = ref(0.62);
const snapEnabled = ref(true);
const sheetBreakpoints = computed(() =>
  snapEnabled.value ? [0.38, 0.62, 1] : [],
);

async function choose(id: string) {
  await native.cancelInteractive();
  await native.replace(`/chat/${id}`, { presentation: "push" });
}
</script>

<template>
  <NativeSheet
    v-model="sheetBreakpoint"
    class="compose-sheet"
    aria-label="New message"
    :breakpoints="sheetBreakpoints"
    :initial-breakpoint="0.62"
  >
    <main class="compose-sheet-content">
      <header class="sheet-header">
        <button type="button" @click="native.dismiss()">Cancel</button>
        <div>
          <h1>New message</h1>
          <small data-testid="sheet-size">
            {{ snapEnabled ? `${Math.round(sheetBreakpoint * 100)}%` : "Auto" }}
          </small>
        </div>
        <button type="button" @click="snapEnabled = !snapEnabled">
          {{ snapEnabled ? "Fit content" : "Use snap points" }}
        </button>
      </header>
      <label class="search-field compose-search">
        <span>To:</span>
        <input v-model="query" autofocus placeholder="Search people" />
      </label>
      <div class="conversation-list">
        <button
          v-for="person in store.people.value.filter((item) =>
            item.name.toLowerCase().includes(query.toLowerCase()),
          )"
          :key="person.id"
          class="conversation-row"
          @click="choose(person.id)"
        >
          <AppAvatar :person="person" />
          <div class="conversation-copy">
            <strong>{{ person.name }}</strong>
            <p>{{ person.handle }}</p>
          </div>
          <span class="chevron">›</span>
        </button>
      </div>
    </main>
  </NativeSheet>
</template>
