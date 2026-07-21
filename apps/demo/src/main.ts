import { createApp } from 'vue'
import { createNativeRouter } from '@native-vue-router/core'
import { createCapacitorAdapter } from '@native-vue-router/capacitor'
import { createElectronRendererAdapter } from '@native-vue-router/electron'
import App from './App.vue'
import { router } from './router'
import './style.css'

const isElectron = navigator.userAgent.toLowerCase().includes('electron')
const platform = isElectron
  ? createElectronRendererAdapter()
  : createCapacitorAdapter({ haptics: true, exitAtRoot: true })

const nativeRouter = createNativeRouter({
  router,
  cache: { maxInactive: 8 },
  platform,
})

const app = createApp(App)
app.use(router)
app.use(nativeRouter)

await router.isReady()
app.mount('#app')
