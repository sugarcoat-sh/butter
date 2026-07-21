import type { App, CSSProperties } from 'vue'
import type {
  RouteLocationNormalizedLoaded,
  RouteLocationRaw,
  Router,
} from 'vue-router'

export type NativePresentationName =
  | 'push'
  | 'reveal'
  | 'slide'
  | 'fade'
  | 'modal'
  | 'sheet'
  | 'none'
  | (string & {})

export type NativeGestureKind = 'push' | 'pop' | 'sibling' | 'present' | 'dismiss'
export type NativeDirection = 'forward' | 'back' | 'up' | 'down'
export type NativeViewStatus = 'active' | 'inactive' | 'preview' | 'evicted'

export interface NativeRouteOptions {
  navigator?: string
  presentation?: NativePresentationName
  transition?: NativePresentationName
  parent?: RouteLocationRaw | ((route: RouteLocationNormalizedLoaded) => RouteLocationRaw)
  siblingGroup?: string
  siblingOrder?: number
  siblingHistory?: 'push' | 'replace'
  cache?: boolean
  gesture?: boolean | 'edge' | 'full'
}

declare module 'vue-router' {
  interface RouteMeta {
    native?: NativeRouteOptions
  }
}

export interface NativeViewEntry {
  key: string
  route: RouteLocationNormalizedLoaded
  status: NativeViewStatus
  mounted: boolean
  synthetic: boolean
  /** True once Vue Router has made this route authoritative. */
  committed: boolean
  lastUsed: number
  scrollX: number
  scrollY: number
}

export interface NativeSourceRect {
  top: number
  left: number
  width: number
  height: number
  viewportWidth: number
  viewportHeight: number
}

export interface NativeTransaction {
  id: number
  kind: NativeGestureKind
  direction: NativeDirection
  presentation: NativePresentationName
  fromKey: string
  toKey: string
  progress: number
  velocity: number
  phase: 'candidate' | 'interactive' | 'settling' | 'committing' | 'cancelled'
  replace: boolean
  sourceRect?: NativeSourceRect
}

export interface NativePresentationContext {
  progress: number
  role: 'from' | 'to'
  direction: NativeDirection
  sourceRect?: NativeSourceRect
}

export interface NativePresentationDefinition {
  name: NativePresentationName
  axis?: 'x' | 'y'
  layerStyle?: (context: NativePresentationContext) => CSSProperties
}

export interface NativePlatformAdapter {
  name: string
  install?: (runtime: NativeRouterRuntime) => void | (() => void) | Promise<void | (() => void)>
  haptic?: (event: 'selection' | 'commit' | 'cancel') => void | Promise<void>
  exitAtRoot?: () => void | Promise<void>
}

export interface NativeRouterOptions {
  router: Router
  cache?: { maxInactive?: number }
  edgeWidth?: number
  platform?: NativePlatformAdapter
  presentations?: NativePresentationDefinition[]
}

export interface NativeNavigationOptions {
  presentation?: NativePresentationName
  replace?: boolean
  direction?: NativeDirection
  sourceRect?: NativeSourceRect
}

export interface NativeRouterRuntime {
  readonly router: Router
  readonly entries: Readonly<{ value: readonly NativeViewEntry[] }>
  readonly activeKey: Readonly<{ value: string }>
  readonly transaction: Readonly<{ value: NativeTransaction | null }>
  readonly canGoBack: Readonly<{ value: boolean }>
  install(app: App): void
  push(to: RouteLocationRaw, options?: NativeNavigationOptions): Promise<boolean>
  replace(to: RouteLocationRaw, options?: NativeNavigationOptions): Promise<boolean>
  sibling(to: RouteLocationRaw, options?: NativeNavigationOptions): Promise<boolean>
  pop(): Promise<boolean>
  present(to: RouteLocationRaw, presentation?: NativePresentationName): Promise<boolean>
  dismiss(): Promise<boolean>
  preload(to: RouteLocationRaw): Promise<RouteLocationNormalizedLoaded>
  beginInteractive(kind: NativeGestureKind, to?: RouteLocationRaw, options?: NativeNavigationOptions): Promise<number | null>
  updateInteractive(progress: number, velocity?: number): void
  finishInteractive(forceCommit?: boolean): Promise<boolean>
  cancelInteractive(): Promise<void>
  registerPresentation(definition: NativePresentationDefinition): void
  presentationFor(name: NativePresentationName): NativePresentationDefinition | undefined
  dispose(): void
}
