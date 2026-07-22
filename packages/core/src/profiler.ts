import { readonly, ref } from "vue";
import type { NativeDiagnosticEvent, NativeRouterRuntime } from "./types";

export interface NativeProfilerOptions {
  /** Extra non-sensitive identifiers such as an application build ID. */
  metadata?: Record<string, string | number | boolean>;
  /** Maximum rAF samples retained. Defaults to 30,000 (about eight minutes at 60 Hz). */
  maxFrames?: number;
}

export interface NativeProfilerFrame {
  at: number;
  delta: number;
  route: string;
  transactionId?: number;
  phase?: string;
  progress?: number;
}

export interface NativeProfilerPerformanceEntry {
  type: "longtask" | "layout-shift" | "resource" | "event";
  at: number;
  duration: number;
  name?: string;
  value?: number;
  size?: number;
  hadRecentInput?: boolean;
}

export interface NativeProfilerTransactionSummary {
  id: number;
  route?: string;
  kind?: string;
  cold?: boolean;
  outcome?: string;
  duration?: number;
  frames: number;
  slowFrames: number;
  p95FrameMs?: number;
  maxFrameMs?: number;
}

export interface NativeProfilerReport {
  schema: "native-vue-router-profile@1";
  startedAt: string;
  duration: number;
  environment: {
    userAgent: string;
    viewport: { width: number; height: number; devicePixelRatio: number };
    displayMode: "standalone" | "browser";
    visibility: DocumentVisibilityState;
    hardwareConcurrency?: number;
    deviceMemory?: number;
  };
  metadata: Record<string, string | number | boolean>;
  summary: {
    frames: number;
    estimatedRefreshMs: number;
    estimatedRefreshHz: number;
    averageFps: number;
    p95FrameMs: number;
    maxFrameMs: number;
    framesOver20ms: number;
    framesOver34ms: number;
    framesOver50ms: number;
    droppedFrames: number;
    longTasks: number;
    cumulativeLayoutShift: number;
  };
  transactions: NativeProfilerTransactionSummary[];
  events: NativeDiagnosticEvent[];
  frames: NativeProfilerFrame[];
  performanceEntries: NativeProfilerPerformanceEntry[];
  visibility: Array<{ at: number; state: DocumentVisibilityState }>;
}

export interface NativeNavigationProfiler {
  readonly recording: Readonly<{ value: boolean }>;
  start(): void;
  stop(): NativeProfilerReport;
  snapshot(): NativeProfilerReport;
  clear(): void;
  toJSON(report?: NativeProfilerReport): string;
  dispose(): void;
}

function round(value: number, digits = 2) {
  const scale = 10 ** digits;
  return Math.round(value * scale) / scale;
}

function percentile(values: number[], position: number) {
  if (!values.length) return 0;
  const sorted = [...values].sort((a, b) => a - b);
  return (
    sorted[
      Math.min(sorted.length - 1, Math.floor((sorted.length - 1) * position))
    ] ?? 0
  );
}

function routeLabel(runtime: NativeRouterRuntime) {
  const route = runtime.router.currentRoute.value;
  return route.name != null
    ? String(route.name)
    : (route.matched.at(-1)?.path ?? route.path);
}

function resourceName(value: string) {
  try {
    const url = new URL(value, window.location.href);
    return url.pathname.split("/").at(-1) || url.pathname;
  } catch {
    return value.split("/").at(-1)?.split("?")[0] ?? "resource";
  }
}

/**
 * Opt-in navigation profiler. It installs no rAF loop or PerformanceObservers
 * until `start()` is called and removes all sampling work in `stop()`.
 */
export function createNativeNavigationProfiler(
  runtime: NativeRouterRuntime,
  options: NativeProfilerOptions = {},
): NativeNavigationProfiler {
  const mutableRecording = ref(false);
  const recording = readonly(mutableRecording);
  const maxFrames = Math.max(300, options.maxFrames ?? 30_000);
  let startedAt = 0;
  let endedAt = 0;
  let startedAtIso = "";
  let previousFrame: number | undefined;
  let animationFrame = 0;
  let frames: NativeProfilerFrame[] = [];
  let events: NativeDiagnosticEvent[] = [];
  let performanceEntries: NativeProfilerPerformanceEntry[] = [];
  let visibility: Array<{ at: number; state: DocumentVisibilityState }> = [];
  let observers: PerformanceObserver[] = [];

  const relative = (timestamp: number) =>
    round(Math.max(0, timestamp - startedAt), 3);

  const removeDiagnostic = runtime.onDiagnostic((event) => {
    if (!mutableRecording.value) return;
    const details =
      event.type === "transaction-start" && typeof document !== "undefined"
        ? {
            ...event.details,
            mountedViews: runtime.cacheStats.value.mounted,
          }
        : event.details;
    events.push({ ...event, timestamp: relative(event.timestamp), details });
  });

  const sampleFrame = (timestamp: number) => {
    if (!mutableRecording.value) return;
    if (previousFrame !== undefined && frames.length < maxFrames) {
      const transaction = runtime.transaction.value;
      frames.push({
        at: relative(timestamp),
        delta: round(timestamp - previousFrame, 3),
        route: routeLabel(runtime),
        transactionId: transaction?.id,
        phase: transaction?.phase,
        progress: transaction ? round(transaction.progress, 4) : undefined,
      });
    }
    previousFrame = timestamp;
    animationFrame = window.requestAnimationFrame(sampleFrame);
  };

  const observe = (type: NativeProfilerPerformanceEntry["type"]) => {
    if (typeof PerformanceObserver === "undefined") return;
    if (!PerformanceObserver.supportedEntryTypes?.includes(type)) return;
    try {
      const observer = new PerformanceObserver((list) => {
        if (!mutableRecording.value) return;
        for (const entry of list.getEntries()) {
          const extra = entry as PerformanceEntry & {
            value?: number;
            hadRecentInput?: boolean;
            transferSize?: number;
            interactionId?: number;
          };
          performanceEntries.push({
            type,
            at: relative(entry.startTime),
            duration: round(entry.duration, 3),
            name:
              type === "resource"
                ? resourceName(entry.name)
                : type === "event"
                  ? entry.name
                  : undefined,
            value: extra.value,
            size: extra.transferSize,
            hadRecentInput: extra.hadRecentInput,
          });
        }
      });
      observer.observe(
        type === "event"
          ? ({
              type,
              buffered: false,
              durationThreshold: 16,
            } as PerformanceObserverInit)
          : ({ type, buffered: false } as PerformanceObserverInit),
      );
      observers.push(observer);
    } catch {
      // Performance entry support differs between Safari, Chromium, and hosts.
    }
  };

  const onVisibility = () => {
    if (mutableRecording.value)
      visibility.push({
        at: relative(performance.now()),
        state: document.visibilityState,
      });
  };

  const stopSampling = () => {
    if (animationFrame) window.cancelAnimationFrame(animationFrame);
    animationFrame = 0;
    for (const observer of observers) observer.disconnect();
    observers = [];
    document.removeEventListener("visibilitychange", onVisibility);
  };

  const transactionSummaries = (baseline: number) => {
    const starts = new Map<number, NativeDiagnosticEvent>();
    const ends = new Map<number, NativeDiagnosticEvent>();
    for (const event of events) {
      if (event.transactionId == null) continue;
      if (event.type === "transaction-start")
        starts.set(event.transactionId, event);
      if (event.type === "transaction-end")
        ends.set(event.transactionId, event);
    }
    return [...starts].map(([id, start]) => {
      const end = ends.get(id);
      const samples = frames
        .filter((frame) => frame.transactionId === id)
        .map((frame) => frame.delta);
      return {
        id,
        route: start.route,
        kind: String(start.details?.kind ?? ""),
        cold: Boolean(start.details?.cold),
        outcome: end?.details?.outcome
          ? String(end.details.outcome)
          : undefined,
        duration: end ? round(end.timestamp - start.timestamp, 3) : undefined,
        frames: samples.length,
        slowFrames: samples.filter((delta) => delta > baseline * 1.5).length,
        p95FrameMs: samples.length
          ? round(percentile(samples, 0.95), 3)
          : undefined,
        maxFrameMs: samples.length ? round(Math.max(...samples), 3) : undefined,
      };
    });
  };

  const snapshot = (): NativeProfilerReport => {
    const duration = startedAt
      ? (mutableRecording.value
          ? performance.now()
          : endedAt || performance.now()) - startedAt
      : 0;
    const deltas = frames
      .map((frame) => frame.delta)
      .filter((delta) => delta > 0 && delta < 250);
    const baseline = Math.max(4, percentile(deltas, 0.1) || 16.667);
    const totalFrameTime = deltas.reduce((sum, value) => sum + value, 0);
    const shifts = performanceEntries
      .filter((entry) => entry.type === "layout-shift" && !entry.hadRecentInput)
      .reduce((sum, entry) => sum + (entry.value ?? 0), 0);
    const nav = navigator as Navigator & { deviceMemory?: number };
    return {
      schema: "native-vue-router-profile@1",
      startedAt: startedAtIso || new Date().toISOString(),
      duration: round(duration, 3),
      environment: {
        userAgent: navigator.userAgent,
        viewport: {
          width: window.innerWidth,
          height: window.innerHeight,
          devicePixelRatio: window.devicePixelRatio,
        },
        displayMode: window.matchMedia("(display-mode: standalone)").matches
          ? "standalone"
          : "browser",
        visibility: document.visibilityState,
        hardwareConcurrency: navigator.hardwareConcurrency,
        deviceMemory: nav.deviceMemory,
      },
      metadata: options.metadata ?? {},
      summary: {
        frames: frames.length,
        estimatedRefreshMs: round(baseline, 3),
        estimatedRefreshHz: round(1000 / baseline, 1),
        averageFps: round(
          totalFrameTime ? (deltas.length * 1000) / totalFrameTime : 0,
          1,
        ),
        p95FrameMs: round(percentile(deltas, 0.95), 3),
        maxFrameMs: round(deltas.length ? Math.max(...deltas) : 0, 3),
        framesOver20ms: deltas.filter((delta) => delta > 20).length,
        framesOver34ms: deltas.filter((delta) => delta > 34).length,
        framesOver50ms: deltas.filter((delta) => delta > 50).length,
        droppedFrames: deltas.filter((delta) => delta > baseline * 1.5).length,
        longTasks: performanceEntries.filter(
          (entry) => entry.type === "longtask",
        ).length,
        cumulativeLayoutShift: round(shifts, 5),
      },
      transactions: transactionSummaries(baseline),
      events: [...events],
      frames: [...frames],
      performanceEntries: [...performanceEntries],
      visibility: [...visibility],
    };
  };

  const clear = () => {
    frames = [];
    events = [];
    performanceEntries = [];
    visibility = [];
    previousFrame = undefined;
    endedAt = 0;
  };

  const start = () => {
    if (mutableRecording.value) return;
    clear();
    startedAt = performance.now();
    endedAt = 0;
    startedAtIso = new Date().toISOString();
    mutableRecording.value = true;
    visibility.push({ at: 0, state: document.visibilityState });
    document.addEventListener("visibilitychange", onVisibility);
    observe("longtask");
    observe("layout-shift");
    observe("resource");
    observe("event");
    animationFrame = window.requestAnimationFrame(sampleFrame);
  };

  const stop = () => {
    endedAt = performance.now();
    mutableRecording.value = false;
    stopSampling();
    return snapshot();
  };

  return {
    recording,
    start,
    stop,
    snapshot,
    clear,
    toJSON: (report = snapshot()) => JSON.stringify(report, null, 2),
    dispose() {
      mutableRecording.value = false;
      stopSampling();
      removeDiagnostic();
    },
  };
}
