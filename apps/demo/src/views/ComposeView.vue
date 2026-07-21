<script setup lang="ts">
import { ref } from 'vue'
import { NativeDismissGesture, useNativeRouter } from '@native-vue-router/core'
import AppAvatar from '../components/AppAvatar.vue'
import { useDemoStore } from '../data'

const native = useNativeRouter()
const store = useDemoStore()
const query = ref('')

async function choose(id: string) {
  await native.cancelInteractive()
  await native.replace(`/chat/${id}`, { presentation: 'push' })
}
</script>

<template>
  <NativeDismissGesture as="main" class="screen sheet-screen">
    <div class="sheet-handle" aria-hidden="true" />
    <header class="sheet-header">
      <button type="button" @click="native.dismiss()">Cancel</button>
      <h1>New message</h1>
      <span />
    </header>
    <label class="search-field compose-search">
      <span>To:</span>
      <input v-model="query" autofocus placeholder="Search people" />
    </label>
    <div class="conversation-list">
      <button v-for="person in store.people.value.filter((item) => item.name.toLowerCase().includes(query.toLowerCase()))" :key="person.id" class="conversation-row" @click="choose(person.id)">
        <AppAvatar :person="person" />
        <div class="conversation-copy"><strong>{{ person.name }}</strong><p>{{ person.handle }}</p></div>
        <span class="chevron">›</span>
      </button>
    </div>
  </NativeDismissGesture>
</template>
