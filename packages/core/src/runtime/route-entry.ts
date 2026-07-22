import type {
  RouteLocationNormalizedLoaded,
  RouteLocationResolved,
} from "vue-router";
import type { NativeDirection, NativeViewEntry } from "../types";

let entrySequence = 0;

export function monotonicNow() {
  return typeof performance === "undefined" ? Date.now() : performance.now();
}

export function diagnosticRoute(
  route: RouteLocationNormalizedLoaded | RouteLocationResolved,
) {
  return route.name != null
    ? String(route.name)
    : (route.matched.at(-1)?.path ?? route.path);
}

export function createViewEntry(
  route: RouteLocationNormalizedLoaded,
  status: NativeViewEntry["status"],
  synthetic = false,
): NativeViewEntry {
  return {
    key: `${route.fullPath}::${++entrySequence}`,
    route,
    presentation:
      route.meta.native?.presentation ?? route.meta.native?.transition,
    status,
    mounted: true,
    synthetic,
    committed: status !== "preview",
    lastUsed: monotonicNow(),
    scrollX: 0,
    scrollY: 0,
  };
}

export function siblingDirection(
  from: RouteLocationNormalizedLoaded,
  to: RouteLocationNormalizedLoaded,
): NativeDirection {
  const fromOrder = from.meta.native?.siblingOrder;
  const toOrder = to.meta.native?.siblingOrder;
  return typeof fromOrder === "number" &&
    typeof toOrder === "number" &&
    toOrder < fromOrder
    ? "back"
    : "forward";
}
