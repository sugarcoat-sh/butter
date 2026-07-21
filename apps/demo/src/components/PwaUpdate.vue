<script setup lang="ts">
import { useRegisterSW } from 'virtual:pwa-register/vue'
import { useNativeRouter } from '@native-vue-router/core'

const native = useNativeRouter()
const { needRefresh, updateServiceWorker } = useRegisterSW()

function update() {
  if (!native.transaction.value) void updateServiceWorker(true)
}
</script>

<template>
  <aside v-if="needRefresh" class="update-toast" role="status">
    <span>A fresh build is ready.</span>
    <button type="button" :disabled="Boolean(native.transaction.value)" @click="update">Update</button>
  </aside>
</template>
