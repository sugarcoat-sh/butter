export * from './types'
export * from './runtime'
export * from './components'
import './style.css'

declare module '@vue/runtime-core' {
  interface ComponentCustomProperties {
    $nativeRouter: import('./types').NativeRouterRuntime
  }
}
