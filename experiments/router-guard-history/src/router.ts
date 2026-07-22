import {
  createRouter,
  createWebHistory,
  type RouteRecordRaw,
} from "vue-router";
import ExperimentPage from "./views/ExperimentPage.vue";
import {
  describeFailure,
  experiment,
  record,
  waitForDecision,
} from "./experiment";

const routes: RouteRecordRaw[] = [
  { path: "/", redirect: "/home" },
  {
    path: "/home",
    component: ExperimentPage,
    props: { title: "Home", color: "#6d5efc" },
  },
  {
    path: "/alpha",
    component: ExperimentPage,
    props: { title: "Alpha", color: "#ef5da8" },
  },
  {
    path: "/beta",
    component: ExperimentPage,
    props: { title: "Beta", color: "#2bbf8a" },
  },
];

export const router = createRouter({
  history: createWebHistory(),
  routes,
});

// This listener sees the raw browser traversal. For a back/forward traversal,
// compare its URL with router.currentRoute in the event log.
window.addEventListener("popstate", () => {
  record("window: popstate", router.currentRoute.value.fullPath);
});

router.beforeEach((to) => {
  record("router: beforeEach", router.currentRoute.value.fullPath, {
    target: to.fullPath,
  });
});

router.beforeResolve(async (to, from) => {
  record("router: beforeResolve entered", router.currentRoute.value.fullPath, {
    target: to.fullPath,
  });
  if (!experiment.holdNextResolve) return;

  experiment.holdNextResolve = false;
  const allow = await waitForDecision(to, from);
  record(
    allow ? "beforeResolve: allowed" : "beforeResolve: rejected",
    router.currentRoute.value.fullPath,
    { target: to.fullPath },
  );
  return allow || false;
});

router.afterEach((to, _from, failure) => {
  record("router: afterEach", router.currentRoute.value.fullPath, {
    target: to.fullPath,
    detail: describeFailure(failure),
  });
});
