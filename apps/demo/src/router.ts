import {
  createRouter,
  createWebHashHistory,
  createWebHistory,
  type RouteRecordRaw,
} from "vue-router";
import { evaluateRuntimeLabEntry, evaluateStoryEntry } from "./guard-state";

const routes: RouteRecordRaw[] = [
  { path: "/", redirect: "/inbox" },
  {
    path: "/inbox",
    name: "inbox",
    component: () => import("./views/InboxView.vue"),
    meta: {
      tab: true,
      native: {
        siblingGroup: "primary",
        siblingOrder: 0,
        siblingHistory: "replace",
        gesture: "full",
      },
    },
  },
  {
    path: "/stories",
    name: "stories",
    component: () => import("./views/StoriesView.vue"),
    beforeEnter: evaluateStoryEntry,
    meta: {
      tab: true,
      native: {
        siblingGroup: "primary",
        siblingOrder: 1,
        siblingHistory: "replace",
        gesture: "full",
      },
    },
  },
  {
    path: "/profile",
    name: "profile",
    component: () => import("./views/ProfileView.vue"),
    meta: {
      tab: true,
      native: {
        siblingGroup: "primary",
        siblingOrder: 2,
        siblingHistory: "replace",
        gesture: "full",
      },
    },
  },
  {
    path: "/profile/runtime-lab",
    name: "runtime-lab",
    component: () => import("./views/RuntimeLabView.vue"),
    beforeEnter: evaluateRuntimeLabEntry,
    meta: {
      tab: true,
      native: {
        siblingGroup: "primary",
        siblingOrder: 3,
        siblingHistory: "push",
        presentation: "slide",
        parent: "/profile",
        gesture: "full",
      },
    },
  },
  {
    path: "/chat/:id",
    name: "chat",
    component: () => import("./views/ChatView.vue"),
    meta: {
      native: { presentation: "push", parent: "/inbox", gesture: "edge" },
    },
  },
  {
    path: "/chat/:id/details",
    name: "chat-details",
    component: () => import("./views/ContactView.vue"),
    meta: {
      native: {
        presentation: "push",
        parent: (route) => `/chat/${String(route.params.id)}`,
        gesture: "edge",
      },
    },
  },
  {
    path: "/compose",
    name: "compose",
    component: () => import("./views/ComposeView.vue"),
    meta: {
      native: { presentation: "sheet", parent: "/inbox", gesture: "full" },
    },
  },
  {
    path: "/settings",
    name: "settings",
    component: () => import("./views/SettingsView.vue"),
    meta: {
      native: { presentation: "push", parent: "/profile", gesture: "edge" },
    },
  },
  {
    path: "/profile/vue-lab/:sample",
    name: "vue-compatibility",
    component: () => import("./views/VueCompatibilityView.vue"),
    meta: {
      native: { presentation: "push", parent: "/profile", gesture: "edge" },
    },
  },
  {
    path: "/profile/vue-lab/:sample/away",
    name: "vue-compatibility-away",
    component: () => import("./views/VueCompatibilityAwayView.vue"),
    meta: {
      native: {
        presentation: "push",
        parent: (route) => ({
          name: "vue-compatibility",
          params: { sample: route.params.sample },
          query: route.query,
          hash: route.hash,
        }),
        gesture: "edge",
      },
    },
  },
];

export const router = createRouter({
  history:
    window.location.protocol === "file:"
      ? createWebHashHistory()
      : createWebHistory(),
  routes,
  scrollBehavior: () => ({ top: 0 }),
});
