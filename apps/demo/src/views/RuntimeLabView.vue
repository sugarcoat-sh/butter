<script setup lang="ts">
import { ref } from 'vue'
import { useNativeViewActiveEffect } from '@native-vue-router/core'
import AppHeader from '../components/AppHeader.vue'
import AsyncLabData from '../components/AsyncLabData.vue'
import { runtimeLabGuard } from '../guard-state'

const mountedSeconds = ref(0)
const mountedAt = Date.now()
const mountId = crypto.randomUUID()

useNativeViewActiveEffect(() => {
  const update = () => {
    mountedSeconds.value = Math.floor((Date.now() - mountedAt) / 1_000)
  }
  update()
  const timer = window.setInterval(update, 200)
  return () => window.clearInterval(timer)
})
</script>

<template>
  <main class="screen screen--tabs runtime-lab-screen" data-testid="runtime-lab-view" :data-mount-id="mountId">
    <AppHeader title="Runtime stress lab" subtitle="A cached push-history sibling" back />

    <section class="lab-intro lab-intro--timer">
      <span>{{ mountedSeconds }}</span>
      <div>
        <strong>Seconds mounted</strong>
        <p
          data-testid="mounted-seconds"
          :data-seconds="mountedSeconds"
        >Elapsed mount time is preserved, while interval work pauses whenever this view is inactive.</p>
      </div>
    </section>

    <section class="settings-group">
      <h2>Suspense boundary</h2>
      <Suspense :timeout="0">
        <AsyncLabData />
        <template #fallback>
          <article class="lab-probe lab-probe--loading" data-testid="async-data-loading" aria-live="polite">
            <span class="lab-spinner" aria-hidden="true" />
            <div>
              <strong>Waiting for async payload</strong>
              <p>Data becomes available one second after the child mounts.</p>
            </div>
          </article>
        </template>
      </Suspense>
    </section>

    <section class="settings-group">
      <h2>Guard and history state</h2>
      <div>
        <span><strong>Entry guard</strong><small>Asynchronous check #{{ runtimeLabGuard.checks }}</small></span>
        <b data-testid="lab-guard-status" :class="{ offline: runtimeLabGuard.status === 'blocked' }">{{ runtimeLabGuard.status }}</b>
      </div>
      <div>
        <span><strong>Sibling history</strong><small>This route pushes instead of replacing Profile</small></span>
        <b>push</b>
      </div>
      <p>Use Back to return to Profile. Because this is a pushed sibling, it is unmounted after its exit animation; replaced primary siblings remain lazily cached instead.</p>
    </section>
  </main>
</template>
