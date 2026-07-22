import type { App, CSSProperties } from "vue";
import type {
  RouteLocationNormalizedLoaded,
  RouteLocationRaw,
  Router,
} from "vue-router";

export type NativePresentationName =
  | "push"
  | "reveal"
  | "slide"
  | "fade"
  | "modal"
  | "sheet"
  | "none"
  | (string & {});

export type NativeGestureKind =
  "push" | "pop" | "sibling" | "present" | "dismiss";
export type NativeDirection = "forward" | "back" | "up" | "down";
export type NativeViewStatus = "active" | "inactive" | "preview" | "evicted";
export type NativeViewRole = "active" | "inactive" | "underlay" | "from" | "to";
export type NativeCachePolicy = boolean | "pin";
export type NativeEvictionReason =
  | "cache-disabled"
  | "cache-limit"
  | "navigation-rejected"
  | "popped"
  | "manual"
  | "trimmed"
  | "memory-pressure";

export type NativeDiagnosticEventType =
  | "route-load-start"
  | "route-load-end"
  | "transaction-start"
  | "view-prepare-start"
  | "view-prepare-end"
  | "commit-start"
  | "transaction-end"
  | "view-evicted";

export interface NativeDiagnosticEvent {
  type: NativeDiagnosticEventType;
  /** Monotonic `performance.now()` timestamp. */
  timestamp: number;
  attempt?: number;
  transactionId?: number;
  /** Route record name or declared path pattern; params and query values are omitted. */
  route?: string;
  duration?: number;
  details?: Record<string, string | number | boolean | undefined>;
}

export interface NativeRouteOptions {
  navigator?: string;
  presentation?: NativePresentationName;
  transition?: NativePresentationName;
  parent?:
    | RouteLocationRaw
    | ((route: RouteLocationNormalizedLoaded) => RouteLocationRaw);
  siblingGroup?: string;
  siblingOrder?: number;
  siblingHistory?: "push" | "replace";
  /** `false` disables retention; `pin` exempts the route from LRU trimming. */
  cache?: NativeCachePolicy;
  gesture?: boolean | "edge" | "full";
}

declare module "vue-router" {
  interface RouteMeta {
    native?: NativeRouteOptions;
  }
}

export interface NativeViewEntry {
  key: string;
  route: RouteLocationNormalizedLoaded;
  /** Presentation retained after commit so persistent surfaces such as sheets keep their layout. */
  presentation?: NativePresentationName;
  /** View kept visually beneath a committed, non-full-screen presentation. */
  underlayKey?: string;
  status: NativeViewStatus;
  mounted: boolean;
  synthetic: boolean;
  /** True once Vue Router has made this route authoritative. */
  committed: boolean;
  lastUsed: number;
  scrollX: number;
  scrollY: number;
  evictionReason?: NativeEvictionReason;
}

export interface NativeCacheStats {
  maxInactive: number;
  descriptors: number;
  mounted: number;
  inactive: number;
  pinned: number;
  evicted: number;
  totalEvictions: number;
  lastEviction?: { key: string; route: string; reason: NativeEvictionReason };
}

export interface NativeViewLifecycle {
  readonly key: string;
  readonly route: Readonly<{ value: RouteLocationNormalizedLoaded }>;
  readonly status: Readonly<{ value: NativeViewStatus }>;
  readonly role: Readonly<{ value: NativeViewRole }>;
  readonly isActive: Readonly<{ value: boolean }>;
  readonly isVisible: Readonly<{ value: boolean }>;
  readonly isPreview: Readonly<{ value: boolean }>;
  readonly isCached: Readonly<{ value: boolean }>;
  readonly evictionReason: Readonly<{
    value: NativeEvictionReason | undefined;
  }>;
}

export interface NativeSourceRect {
  top: number;
  left: number;
  width: number;
  height: number;
  viewportWidth: number;
  viewportHeight: number;
}

export interface NativeTransaction {
  id: number;
  kind: NativeGestureKind;
  direction: NativeDirection;
  presentation: NativePresentationName;
  fromKey: string;
  toKey: string;
  progress: number;
  velocity: number;
  phase: "candidate" | "interactive" | "settling" | "committing" | "cancelled";
  replace: boolean;
  sourceRect?: NativeSourceRect;
}

export interface NativePresentationContext {
  progress: number;
  role: "from" | "to";
  direction: NativeDirection;
  sourceRect?: NativeSourceRect;
}

export interface NativePresentationDefinition {
  name: NativePresentationName;
  axis?: "x" | "y";
  layerStyle?: (context: NativePresentationContext) => CSSProperties;
}

export interface NativePlatformAdapter {
  name: string;
  install?: (
    runtime: NativeRouterRuntime,
  ) => void | (() => void) | Promise<void | (() => void)>;
  haptic?: (event: "selection" | "commit" | "cancel") => void | Promise<void>;
  exitAtRoot?: () => void | Promise<void>;
}

export interface NativeRouterOptions {
  router: Router;
  cache?: { maxInactive?: number };
  edgeWidth?: number;
  platform?: NativePlatformAdapter;
  presentations?: NativePresentationDefinition[];
}

export interface NativeNavigationOptions {
  presentation?: NativePresentationName;
  replace?: boolean;
  direction?: NativeDirection;
  sourceRect?: NativeSourceRect;
}

export interface NativeRouterRuntime {
  readonly router: Router;
  readonly entries: Readonly<{ value: readonly NativeViewEntry[] }>;
  readonly activeKey: Readonly<{ value: string }>;
  readonly transaction: Readonly<{ value: NativeTransaction | null }>;
  readonly canGoBack: Readonly<{ value: boolean }>;
  readonly cacheStats: Readonly<{ value: NativeCacheStats }>;
  install(app: App): void;
  push(
    to: RouteLocationRaw,
    options?: NativeNavigationOptions,
  ): Promise<boolean>;
  replace(
    to: RouteLocationRaw,
    options?: NativeNavigationOptions,
  ): Promise<boolean>;
  sibling(
    to: RouteLocationRaw,
    options?: NativeNavigationOptions,
  ): Promise<boolean>;
  pop(): Promise<boolean>;
  present(
    to: RouteLocationRaw,
    presentation?: NativePresentationName,
  ): Promise<boolean>;
  dismiss(): Promise<boolean>;
  preload(to: RouteLocationRaw): Promise<RouteLocationNormalizedLoaded>;
  beginInteractive(
    kind: NativeGestureKind,
    to?: RouteLocationRaw,
    options?: NativeNavigationOptions,
  ): Promise<number | null>;
  updateInteractive(progress: number, velocity?: number): void;
  finishInteractive(forceCommit?: boolean): Promise<boolean>;
  cancelInteractive(): Promise<void>;
  /** Unmount every inactive instance matching this location. Active and transitioning views are never unloaded. */
  unload(to: RouteLocationRaw): number;
  /** Unmount inactive cached views while retaining route/history descriptors. */
  trimCache(options?: {
    includePinned?: boolean;
    reason?: NativeEvictionReason;
  }): void;
  /** Subscribe to timing-safe runtime diagnostics. No per-frame events are emitted here. */
  onDiagnostic(listener: (event: NativeDiagnosticEvent) => void): () => void;
  registerPresentation(definition: NativePresentationDefinition): void;
  presentationFor(
    name: NativePresentationName,
  ): NativePresentationDefinition | undefined;
  dispose(): void;
}
