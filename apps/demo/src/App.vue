<script setup lang="ts">
import { computed } from 'vue'
import { NativeNavigator, NativeRouterView } from '@native-vue-router/core'
import { NativeTabBar, type NativeTabItem } from '@native-vue-router/preset-native'
import { useRoute } from 'vue-router'
import PwaUpdate from './components/PwaUpdate.vue'
import { profilerRecording } from './navigation-profiler'

const route = useRoute()
const siblingRoutes = ['/inbox', '/stories', '/profile', '/profile/runtime-lab']
const showTabs = computed(() => Boolean(route.meta.tab))
const tabs: NativeTabItem[] = [
  { label: 'Inbox', to: '/inbox', icon: '◉' },
  { label: 'Stories', to: '/stories', icon: '◎' },
  { label: 'You', to: '/profile', icon: '◇', activeWhen: (current) => current.path.startsWith('/profile') },
]
</script>

<template>
  <div class="app-frame">
    <NativeNavigator :siblings="siblingRoutes">
      <NativeRouterView />
    </NativeNavigator>
    <NativeTabBar v-if="showTabs" :items="tabs" class="app-tabs" />
    <div v-if="profilerRecording" class="profiler-badge" aria-live="polite"><i /> Profiling navigation</div>
    <PwaUpdate />
  </div>
</template>
