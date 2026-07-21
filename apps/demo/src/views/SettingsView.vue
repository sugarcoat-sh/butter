<script setup lang="ts">
import { ref } from 'vue'
import { useNativeRouter } from '@native-vue-router/core'
import AppHeader from '../components/AppHeader.vue'
import { useDemoStore } from '../data'
import {
  profilerHasCapture,
  profilerRecording,
  shareDemoProfile,
  startDemoProfile,
  stopDemoProfile,
} from '../navigation-profiler'
import { pwaBuildId, pwaEnvironment } from '../pwa'

const store = useDemoStore()
const native = useNativeRouter()
const unloadResult = ref('Unload cached Stories')
const profileStatus = ref(profilerRecording.value ? 'Recording navigation now' : 'Ready to record')

function describeProfile(report: ReturnType<typeof stopDemoProfile>) {
  return `${report.transactions.length} navigations · ${report.summary.droppedFrames} dropped frames · ${report.summary.p95FrameMs} ms p95`
}

function startProfile() {
  startDemoProfile(native)
  profileStatus.value = 'Recording. Leave this page, reproduce the jank, then return here.'
}

function stopProfile() {
  profileStatus.value = describeProfile(stopDemoProfile(native))
}

async function exportProfile() {
  try {
    const result = await shareDemoProfile(native)
    profileStatus.value = `${describeProfile(result.report)} · ${result.method}`
  } catch (error) {
    if ((error as DOMException)?.name !== 'AbortError') profileStatus.value = 'Profile export failed'
  }
}

function unloadStories() {
  const count = native.unload('/stories')
  unloadResult.value = count ? `Unloaded ${count} Stories view` : 'Stories is not cached'
}
</script>

<template>
  <main class="screen">
    <AppHeader title="Navigation lab" subtitle="Runtime controls" back />
    <section class="lab-intro">
      <span>60</span>
      <div><strong>FPS baseline</strong><p>Interactive layers use transform and opacity only.</p></div>
    </section>
    <section class="settings-group">
      <h2>PWA environment</h2>
      <div><span><strong>Display mode</strong><small>Home Screen installation state</small></span><b :class="{ offline: !pwaEnvironment.standalone }">{{ pwaEnvironment.standalone ? 'Standalone' : 'Browser tab' }}</b></div>
      <div><span><strong>Offline worker</strong><small>Cached application shell</small></span><b :class="{ offline: pwaEnvironment.serviceWorker !== 'ready' }">{{ pwaEnvironment.serviceWorker }}</b></div>
      <div><span><strong>App build</strong><small>{{ pwaBuildId }}</small></span><b :class="{ offline: pwaEnvironment.updateState === 'error' }">{{ pwaEnvironment.updateState }} · {{ pwaEnvironment.updateChecks }} checks</b></div>
      <div><span><strong>iOS edge ownership</strong><small>Leading-edge touches claimed by this app: {{ pwaEnvironment.edgeClaims }}</small></span><b :class="{ offline: !pwaEnvironment.edgeGuard }">{{ pwaEnvironment.edgeGuard ? 'App reserved' : pwaEnvironment.ios ? 'Install required' : 'Not iOS' }}</b></div>
      <p v-if="pwaEnvironment.ios && !pwaEnvironment.standalone">In Safari, choose Share → Add to Home Screen, then launch the new icon. Edge interception is intentionally disabled inside a normal browser tab.</p>
      <p v-else-if="pwaEnvironment.ios">The leading edge is reserved before WebKit navigation begins. Open a conversation and drag from the extreme left edge to verify the live back preview.</p>
    </section>
    <section class="settings-group">
      <h2>Frame pacing profiler</h2>
      <div><span><strong>{{ profilerRecording ? 'Recording' : 'Profiler idle' }}</strong><small data-testid="profile-status">{{ profileStatus }}</small></span><b :class="{ offline: !profilerRecording }">{{ profilerRecording ? 'LIVE' : 'OFF' }}</b></div>
      <p>Start here, reproduce the choppy navigation, return here, then stop and export. The JSON includes rAF frame intervals and navigation phases but omits route params, query values, and application data.</p>
    </section>
    <div class="profiler-controls">
      <button type="button" data-testid="profile-start" :disabled="profilerRecording" @click="startProfile">Start profiling</button>
      <button type="button" data-testid="profile-stop" :disabled="!profilerRecording" @click="stopProfile">Stop</button>
      <button type="button" data-testid="profile-export" :disabled="!profilerHasCapture" @click="exportProfile">Share JSON</button>
    </div>
    <section class="settings-group">
      <h2>Native view cache</h2>
      <div><span><strong>Mounted views</strong><small>{{ native.cacheStats.value.inactive }} inactive of {{ native.cacheStats.value.maxInactive }} allowed</small></span><b data-testid="cache-mounted">{{ native.cacheStats.value.mounted }}</b></div>
      <div><span><strong>Route descriptors</strong><small>{{ native.cacheStats.value.evicted }} currently evicted</small></span><b>{{ native.cacheStats.value.descriptors }}</b></div>
      <div><span><strong>Total evictions</strong><small>{{ native.cacheStats.value.lastEviction?.reason ?? 'No eviction yet' }}</small></span><b data-testid="cache-evictions">{{ native.cacheStats.value.totalEvictions }}</b></div>
      <p>Sibling tabs are created on first visit, then retained. Back-stack screens stay warm only while they remain useful as a predictive-back target.</p>
    </section>
    <button class="reset-button reset-button--neutral" type="button" @click="native.trimCache()">Trim inactive view cache</button>
    <button class="reset-button reset-button--neutral" data-testid="unload-stories" type="button" @click="unloadStories">{{ unloadResult }}</button>
    <section class="settings-group">
      <h2>Simulation</h2>
      <label><span><strong>Network latency</strong><small>{{ store.settings.simulatedLatency }} ms</small></span><input v-model.number="store.settings.simulatedLatency" type="range" min="0" max="1200" step="20" /></label>
      <label><span><strong>Force message failures</strong><small>Test optimistic UI</small></span><input v-model="store.settings.simulateFailures" type="checkbox" /></label>
      <div><span><strong>Connection</strong><small>Browser network state</small></span><b :class="{ offline: store.offline.value }">{{ store.offline.value ? 'Offline' : 'Online' }}</b></div>
    </section>
    <section class="settings-group">
      <h2>Gesture recipes</h2>
      <p>Hold an edge-back gesture at any progress, swipe between primary routes, drag a conversation, or open the compose sheet.</p>
    </section>
    <button class="reset-button" type="button" @click="store.reset">Reset offline demo data</button>
  </main>
</template>
