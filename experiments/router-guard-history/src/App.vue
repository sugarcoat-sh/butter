<script setup lang="ts">
import { computed, ref } from "vue";
import { RouterView } from "vue-router";
import { experiment, record } from "./experiment";
import { router } from "./router";

const renderTick = ref(0);
const browserUrl = computed(() => {
  renderTick.value;
  return `${window.location.pathname}${window.location.search}${window.location.hash}`;
});
const historyPosition = computed(() => {
  renderTick.value;
  return window.history.state?.position ?? "not available";
});

function refreshBrowserState() {
  renderTick.value += 1;
}

window.addEventListener("popstate", refreshBrowserState);
router.afterEach(refreshBrowserState);

function navigate(kind: "push" | "replace", target: string) {
  record(`action: ${kind}(${target})`, router.currentRoute.value.fullPath, {
    target,
  });
  void router[kind](target).then(() => refreshBrowserState());
}

function back() {
  record("action: router.back()", router.currentRoute.value.fullPath);
  router.back();
}

function settle(allow: boolean) {
  experiment.pendingGuard?.settle(allow);
}

function clearLog() {
  experiment.logs.splice(0);
}
</script>

<template>
  <main>
    <header>
      <p class="eyebrow">Vue Router experiment</p>
      <h1>What changes while <code>beforeResolve</code> is pending?</h1>
      <p class="intro">
        Pause the next resolve guard, navigate, and compare the browser URL with
        Vue Router's authoritative route.
      </p>
    </header>

    <section class="status-grid">
      <div>
        <span>Browser URL</span>
        <strong>{{ browserUrl }}</strong>
      </div>
      <div>
        <span>router.currentRoute</span>
        <strong>{{ router.currentRoute.value.fullPath }}</strong>
      </div>
      <div>
        <span>history.state.position</span>
        <strong>{{ historyPosition }}</strong>
      </div>
    </section>

    <section class="controls">
      <label class="hold-toggle">
        <input v-model="experiment.holdNextResolve" type="checkbox" />
        Pause the next <code>beforeResolve</code>
      </label>

      <div class="button-row">
        <button @click="navigate('push', '/home')">Push Home</button>
        <button @click="navigate('push', '/alpha')">Push Alpha</button>
        <button @click="navigate('push', '/beta')">Push Beta</button>
        <button @click="navigate('replace', '/alpha')">Replace Alpha</button>
        <button class="back" @click="back">Router Back</button>
      </div>

      <div v-if="experiment.pendingGuard" class="gate">
        <div>
          <span>Navigation paused</span>
          <strong>
            {{ experiment.pendingGuard.from }} →
            {{ experiment.pendingGuard.to }}
          </strong>
        </div>
        <button class="allow" @click="settle(true)">Allow navigation</button>
        <button class="reject" @click="settle(false)">Reject navigation</button>
      </div>
    </section>

    <RouterView />

    <section class="log-panel">
      <div class="log-heading">
        <div>
          <p class="eyebrow">Event timeline</p>
          <h2>Newest event first</h2>
        </div>
        <button class="quiet" @click="clearLog">Clear log</button>
      </div>

      <div class="log-table">
        <div class="log-row log-labels">
          <span>Time / event</span>
          <span>Browser URL</span>
          <span>Current route</span>
          <span>Target / result</span>
        </div>
        <div v-for="entry in experiment.logs" :key="entry.id" class="log-row">
          <span
            ><small>{{ entry.elapsed }}</small
            >{{ entry.event }}</span
          >
          <code>{{ entry.browserUrl }}</code>
          <code>{{ entry.currentRoute }}</code>
          <span>
            <code v-if="entry.target">{{ entry.target }}</code>
            <small v-if="entry.detail">{{ entry.detail }}</small>
          </span>
        </div>
      </div>
    </section>

    <aside>
      <strong>Suggested test</strong>
      Push Alpha, then Beta. Enable the pause checkbox and click Router Back.
      While the guard is paused, inspect the two route values and then try both
      rejection and approval.
    </aside>
  </main>
</template>
