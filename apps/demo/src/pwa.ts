import { reactive, readonly } from "vue";
import type { NativePlatformAdapter } from "@native-vue-router/core";

interface StandaloneNavigator extends Navigator {
  standalone?: boolean;
}

type ServiceWorkerState = "unsupported" | "installing" | "ready";
export type PwaUpdateState =
  "idle" | "checking" | "current" | "ready" | "error";

declare const __NVR_BUILD_ID__: string;

export const pwaBuildId = __NVR_BUILD_ID__;

const state = reactive({
  ios: false,
  standalone: false,
  edgeGuard: false,
  edgeClaims: 0,
  serviceWorker: "installing" as ServiceWorkerState,
  updateState: "idle" as PwaUpdateState,
  updateChecks: 0,
});

export const pwaEnvironment = readonly(state);

export function recordPwaUpdateState(
  updateState: PwaUpdateState,
  checked = false,
) {
  state.updateState = updateState;
  if (checked) state.updateChecks += 1;
  document.documentElement.dataset.pwaUpdateState = state.updateState;
  document.documentElement.dataset.pwaUpdateChecks = String(state.updateChecks);
}

export function isIOSWebKit() {
  const navigatorWithTouch = navigator as Navigator & {
    maxTouchPoints?: number;
  };
  return (
    /iPad|iPhone|iPod/.test(navigator.userAgent) ||
    (/Macintosh/.test(navigator.userAgent) &&
      (navigatorWithTouch.maxTouchPoints ?? 0) > 1)
  );
}

export function isStandalonePwa() {
  return (
    Boolean((navigator as StandaloneNavigator).standalone) ||
    window.matchMedia("(display-mode: standalone)").matches ||
    window.matchMedia("(display-mode: fullscreen)").matches
  );
}

function updateEnvironment() {
  state.ios = isIOSWebKit();
  state.standalone = isStandalonePwa();
  state.edgeGuard = state.ios && state.standalone;
  document.documentElement.dataset.pwaPlatform = state.ios ? "ios" : "other";
  document.documentElement.dataset.pwaDisplayMode = state.standalone
    ? "standalone"
    : "browser";
  document.documentElement.dataset.pwaEdgeGuard = state.edgeGuard
    ? "active"
    : "inactive";
  document.documentElement.dataset.pwaEdgeClaims = String(state.edgeClaims);
  document.documentElement.dataset.pwaUpdateState = state.updateState;
  document.documentElement.dataset.pwaUpdateChecks = String(state.updateChecks);
}

export interface PwaAdapterOptions {
  edgeWidth?: number;
}

/**
 * Reserves the leading edge in an installed iOS Home Screen app before
 * WebKit can turn the touch into back/forward history navigation.
 *
 * Safari does not expose WKWebView's native gesture switch to web content,
 * so this is deliberately scoped to standalone mode and reinforced by CSS.
 */
export function createPwaAdapter(
  options: PwaAdapterOptions = {},
): NativePlatformAdapter {
  const edgeWidth = options.edgeWidth ?? 32;
  return {
    name: "pwa",
    install() {
      updateEnvironment();
      const displayMode = window.matchMedia("(display-mode: standalone)");
      const update = () => updateEnvironment();
      displayMode.addEventListener("change", update);
      document.addEventListener("visibilitychange", update);

      if (!("serviceWorker" in navigator)) state.serviceWorker = "unsupported";
      else {
        state.serviceWorker = navigator.serviceWorker.controller
          ? "ready"
          : "installing";
        void navigator.serviceWorker.ready.then(() => {
          state.serviceWorker = "ready";
        });
        navigator.serviceWorker.addEventListener(
          "controllerchange",
          updateServiceWorkerState,
        );
      }

      let reservedTouch: number | null = null;
      const touchAtLeadingEdge = (event: TouchEvent) => {
        if (!state.edgeGuard || event.touches.length !== 1) return undefined;
        if (
          !(event.target instanceof Element) ||
          !event.target.closest(".nvr-navigator")
        )
          return undefined;
        const touch = event.touches[0];
        const rtl =
          getComputedStyle(document.documentElement).direction === "rtl";
        const atEdge = rtl
          ? window.innerWidth - touch.clientX <= edgeWidth
          : touch.clientX <= edgeWidth;
        return atEdge ? touch : undefined;
      };
      const reserveEdge = (event: TouchEvent) => {
        const touch = touchAtLeadingEdge(event);
        if (!touch) return;
        reservedTouch = touch.identifier;
        state.edgeClaims += 1;
        document.documentElement.dataset.pwaEdgeClaims = String(
          state.edgeClaims,
        );
        event.preventDefault();
      };
      const holdEdge = (event: TouchEvent) => {
        if (reservedTouch === null) return;
        if (
          [...event.touches].some((touch) => touch.identifier === reservedTouch)
        )
          event.preventDefault();
      };
      const releaseEdge = () => {
        reservedTouch = null;
      };

      document.addEventListener("touchstart", reserveEdge, {
        capture: true,
        passive: false,
      });
      document.addEventListener("touchmove", holdEdge, {
        capture: true,
        passive: false,
      });
      document.addEventListener("touchend", releaseEdge, {
        capture: true,
        passive: true,
      });
      document.addEventListener("touchcancel", releaseEdge, {
        capture: true,
        passive: true,
      });

      return () => {
        displayMode.removeEventListener("change", update);
        document.removeEventListener("visibilitychange", update);
        if ("serviceWorker" in navigator)
          navigator.serviceWorker.removeEventListener(
            "controllerchange",
            updateServiceWorkerState,
          );
        document.removeEventListener("touchstart", reserveEdge, true);
        document.removeEventListener("touchmove", holdEdge, true);
        document.removeEventListener("touchend", releaseEdge, true);
        document.removeEventListener("touchcancel", releaseEdge, true);
      };
    },
  };
}

function updateServiceWorkerState() {
  state.serviceWorker = "ready";
}
