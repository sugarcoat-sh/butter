<script setup lang="ts">
import { computed, nextTick, onMounted, ref } from 'vue'
import { NativeLink } from '@native-vue-router/core'
import { useRoute } from 'vue-router'
import AppAvatar from '../components/AppAvatar.vue'
import AppHeader from '../components/AppHeader.vue'
import { relativeTime, useDemoStore } from '../data'

const route = useRoute()
const store = useDemoStore()
const id = computed(() => String(route.params.id))
const conversation = computed(() => store.conversations.value.find((item) => item.id === id.value))
const person = computed(() => store.personFor(id.value))
const draft = ref('')
const list = ref<HTMLElement | null>(null)

async function send() {
  const body = draft.value
  if (!body.trim()) return
  draft.value = ''
  void store.sendMessage(id.value, body)
  await nextTick()
  list.value?.scrollTo({ top: list.value.scrollHeight, behavior: 'smooth' })
}

onMounted(() => {
  store.markRead(id.value)
  list.value?.scrollTo({ top: list.value.scrollHeight })
})
</script>

<template>
  <main v-if="conversation && person" class="screen chat-screen">
    <AppHeader :title="person.name" :subtitle="person.online ? 'Online now' : person.handle" back>
      <NativeLink :to="`/chat/${id}/details`" class="avatar-button" aria-label="Conversation details">
        <AppAvatar :person="person" size="sm" />
      </NativeLink>
    </AppHeader>

    <div ref="list" class="message-list">
      <div class="message-day">Today</div>
      <article v-for="message in conversation.messages" :key="message.id" class="message" :class="{ 'message--mine': message.mine }">
        <p>{{ message.body }}</p>
        <footer>
          <time>{{ relativeTime(message.sentAt) }}</time>
          <span v-if="message.mine">{{ message.status === 'failed' ? 'Tap to retry' : message.status }}</span>
        </footer>
      </article>
      <div v-if="person.online" class="typing-pill"><i /><i /><i /></div>
    </div>

    <form class="composer" @submit.prevent="send">
      <button type="button" aria-label="Add attachment">＋</button>
      <input v-model="draft" aria-label="Message" :placeholder="`Message ${person.name.split(' ')[0]}`" />
      <button class="send-button" type="submit" :disabled="!draft.trim()" aria-label="Send">↑</button>
    </form>
  </main>
  <main v-else class="screen empty-state"><h1>Conversation not found</h1></main>
</template>
