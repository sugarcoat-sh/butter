import { reactive } from "vue";
import type {
  NavigationFailure,
  RouteLocationNormalizedLoaded,
} from "vue-router";

export interface ExperimentLog {
  id: number;
  elapsed: string;
  event: string;
  browserUrl: string;
  currentRoute: string;
  target?: string;
  historyPosition?: unknown;
  detail?: string;
}

interface PendingGuard {
  to: string;
  from: string;
  settle(allow: boolean): void;
}

const startedAt = performance.now();
let sequence = 0;

export const experiment = reactive<{
  holdNextResolve: boolean;
  pendingGuard: PendingGuard | null;
  logs: ExperimentLog[];
}>({
  holdNextResolve: false,
  pendingGuard: null,
  logs: [],
});

function browserUrl() {
  return `${window.location.pathname}${window.location.search}${window.location.hash}`;
}

export function record(
  event: string,
  currentRoute: string,
  options: { target?: string; detail?: string } = {},
) {
  experiment.logs.unshift({
    id: ++sequence,
    elapsed: `${(performance.now() - startedAt).toFixed(1)} ms`,
    event,
    browserUrl: browserUrl(),
    currentRoute,
    target: options.target,
    historyPosition: window.history.state?.position,
    detail: options.detail,
  });
}

export function waitForDecision(
  to: RouteLocationNormalizedLoaded,
  from: RouteLocationNormalizedLoaded,
) {
  return new Promise<boolean>((resolve) => {
    experiment.pendingGuard = {
      to: to.fullPath,
      from: from.fullPath,
      settle(allow) {
        experiment.pendingGuard = null;
        resolve(allow);
      },
    };
  });
}

export function describeFailure(failure?: NavigationFailure | void) {
  return failure
    ? `navigation failure type ${String(failure.type)}`
    : "navigation confirmed";
}
