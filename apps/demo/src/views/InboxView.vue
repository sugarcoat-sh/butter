<script setup lang="ts">
import { computed, ref } from 'vue'
import { NativeGestureLink, useNativeRouter } from '@native-vue-router/core'
import AppAvatar from '../components/AppAvatar.vue'
import AppHeader from '../components/AppHeader.vue'
import { relativeTime, useDemoStore } from '../data'

const store = useDemoStore()
const native = useNativeRouter()
const query = ref('')
const filtered = computed(() => store.conversations.value.filter((conversation) => {
  const person = store.personFor(conversation.personId)
  return person?.name.toLowerCase().includes(query.value.toLowerCase())
}))
</script>

<template>
  <main class="screen screen--tabs">
    <AppHeader title="Messages" subtitle="Thursday, 16 July" large>
      <button class="round-button" type="button" aria-label="Compose" @click="native.present('/compose', 'sheet')">＋</button>
    </AppHeader>

    <section class="content-stack">
      <label class="search-field">
        <span aria-hidden="true">⌕</span>
        <input v-model="query" type="search" placeholder="Search conversations" />
      </label>

      <div class="story-strip" aria-label="Online friends">
        <div v-for="person in store.people.value.filter((item) => item.online)" :key="person.id" class="story-person">
          <AppAvatar :person="person" size="lg" />
          <span>{{ person.name.split(' ')[0] }}</span>
        </div>
      </div>

      <div class="section-heading">
        <h2>Recent</h2>
        <span>Drag a conversation left</span>
      </div>

      <div class="conversation-list">
        <NativeGestureLink
          v-for="conversation in filtered"
          :key="conversation.id"
          :to="`/chat/${conversation.id}`"
          presentation="reveal"
          direction="left"
          class="conversation-row"
        >
          <template v-if="store.personFor(conversation.personId)" >
            <AppAvatar :person="store.personFor(conversation.personId)!" size="md" />
            <div class="conversation-copy">
              <div>
                <strong>{{ store.personFor(conversation.personId)?.name }}</strong>
                <time>{{ relativeTime(conversation.messages.at(-1)?.sentAt ?? 0) }}</time>
              </div>
              <p>{{ conversation.messages.at(-1)?.body }}</p>
            </div>
            <span v-if="conversation.unread" class="unread-badge">{{ conversation.unread }}</span>
            <span v-else class="chevron" aria-hidden="true">›</span>
          </template>
        </NativeGestureLink>
      </div>
    </section>
  </main>
</template>
