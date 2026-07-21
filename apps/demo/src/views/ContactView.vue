<script setup lang="ts">
import { computed } from 'vue'
import { useRoute } from 'vue-router'
import AppAvatar from '../components/AppAvatar.vue'
import AppHeader from '../components/AppHeader.vue'
import { useDemoStore } from '../data'

const route = useRoute()
const store = useDemoStore()
const person = computed(() => store.personFor(String(route.params.id)))
</script>

<template>
  <main v-if="person" class="screen">
    <AppHeader title="Details" back />
    <section class="contact-hero">
      <AppAvatar :person="person" size="xl" />
      <h1>{{ person.name }}</h1>
      <p>{{ person.handle }}</p>
      <p>{{ person.bio }}</p>
    </section>
    <section class="contact-actions">
      <button><span>◌</span>Audio</button>
      <button><span>▣</span>Video</button>
      <button><span>⌕</span>Search</button>
    </section>
    <section class="settings-list">
      <button><span>▧</span><strong>Shared media</strong><i>24</i></button>
      <button><span>♧</span><strong>Mute notifications</strong><i>Off</i></button>
      <button class="danger"><span>⊘</span><strong>Block contact</strong><i /></button>
    </section>
  </main>
</template>
