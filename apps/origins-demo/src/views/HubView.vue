<script setup lang="ts">
import {
  OriginGesture,
  above,
  gesture,
  originView,
  slideLeft,
  useOrigin,
  type OriginChoreography,
} from "@native-vue-router/core-v2";
import InstanceCard from "../components/InstanceCard.vue";
import { useDemoInstance } from "../lab-state";
import { coverUp, focusPortal } from "../motions";
import ChatView from "./ChatView.vue";
import DirectionLabView from "./DirectionLabView.vue";
import EdgePredicateView from "./EdgePredicateView.vue";
import FirstView from "./FirstView.vue";
import GalleryView from "./GalleryView.vue";
import NestedScenesView from "./NestedScenesView.vue";
import PaymentDetailsView from "./PaymentDetailsView.vue";
import PartialDrawerPageView from "./PartialDrawerPageView.vue";
import PlayerView from "./PlayerView.vue";

const origin = useOrigin();
const identity = useDemoInstance("Hub");

function viewFor(component: Parameters<typeof originView>[0], name: string) {
  return originView(component, undefined, {
    key: name.toLowerCase().replaceAll(" ", "-"),
    name,
  });
}

function actionFor(
  component: Parameters<typeof originView>[0],
  name: string,
  choreography: OriginChoreography,
) {
  return above(viewFor(component, name), choreography);
}

/*
 * No `.from` is declared: every eligible pointer-down on the Hub can become
 * this leftward gesture once movement passes the direction lock.
 */
const enterChainGesture = gesture.to
  .left()
  // .complete(
  //   ({ progress, velocity }) =>
  //     progress >= 0.3 || (progress >= 0.05 && velocity >= 0.8),
  // )
  .navigate(() => above(viewFor(FirstView, "Chain X")))
  .animate(slideLeft);

const openChain = () => actionFor(FirstView, "Chain X", slideLeft);
const openDirections = () =>
  actionFor(DirectionLabView, "Direction Lab", focusPortal);
const openGallery = () => actionFor(GalleryView, "Gallery", focusPortal);
const openPlayer = () => actionFor(PlayerView, "Player", coverUp);
const openChat = () => actionFor(ChatView, "Locked Chat", slideLeft);
const openPredicate = () =>
  actionFor(EdgePredicateView, "Predicate Edge", focusPortal);
const openNestedScenes = () =>
  actionFor(NestedScenesView, "Nested Scenes", focusPortal);
const openCheckout = () =>
  actionFor(PaymentDetailsView, "Payment Details", slideLeft);
const openPartialDrawer = () =>
  actionFor(PartialDrawerPageView, "Partial Drawer", focusPortal);

const labs = [
  {
    number: "01",
    title: "Concurrent chain",
    description: "Swipe through X→Y→Z→Ω before the preceding springs settle.",
    tags: ["4 live nodes", "frame composition"],
    action: openChain,
    accent: "violet",
  },
  {
    number: "02",
    title: "Direction matrix",
    description:
      "One component declares horizontal, vertical, and edge-only behavior.",
    tags: ["multi-axis", "custom flip"],
    action: openDirections,
    accent: "cyan",
  },
  {
    number: "03",
    title: "Focus gallery",
    description:
      "Programmatic card selection and gesture-driven photo traversal.",
    tags: ["portal", "local state"],
    action: openGallery,
    accent: "amber",
  },
  {
    number: "04",
    title: "Native player",
    description:
      "A vertical cover with media state and intentionally no back edge.",
    tags: ["vertical dismiss", "gesture policy"],
    action: openPlayer,
    accent: "green",
  },
  {
    number: "05",
    title: "Locked chat",
    description:
      "A Snapchat-style page that exposes only an explicit back button.",
    tags: ["blocked edge", "form state"],
    action: openChat,
    accent: "rose",
  },
  {
    number: "06",
    title: "Predicate edge",
    description: "Swipe down from a dynamic left-edge region to drop a dialog.",
    tags: ["custom hit test", "axis arbitration"],
    action: openPredicate,
    accent: "lime",
  },
  {
    number: "07",
    title: "Nested scenes",
    description:
      "Carousels and decks with local history—including deliberate gesture conflicts.",
    tags: ["carousel", "nested ownership"],
    action: openNestedScenes,
    accent: "blue",
  },
  {
    number: "08",
    title: "Replace checkout",
    description:
      "Confirm a mock payment, replace its mounted entry, then test where back returns.",
    tags: ["atomic replace", "history rewrite"],
    action: openCheckout,
    accent: "teal",
  },
  {
    number: "09",
    title: "Partial drawer",
    description:
      "Push a connected drawer two-thirds across while the live source occupies the final third.",
    tags: ["persistent effects", "partial view"],
    action: openPartialDrawer,
    accent: "orange",
  },
] as const;
</script>

<template>
  <OriginGesture class="lab-page hub-view" :gesture="enterChainGesture">
    <keep-alive>
      <header class="hub-header">
        <div>
          <div class="eyebrow">Routeless origins · interactive field guide</div>
          <h1>A navigation engine made of component-owned movement.</h1>
          <p>
            No route table decides what this screen can do. Every lab below
            creates its target, chooses its choreography, and declares its own
            gesture policy.
          </p>
        </div>
        <InstanceCard
          label="Hub instance"
          :instance="identity.instance"
          :status="identity.status.value"
        />
      </header>

      <main class="lab-grid">
        <button
          v-for="lab in labs"
          :key="lab.number"
          type="button"
          data-origin-gesture="ignore"
          class="lab-card"
          :class="`lab-card--${lab.accent}`"
          @click="origin.perform(lab.action())"
        >
          <span class="lab-number">{{ lab.number }}</span>
          <span class="lab-copy">
            <strong>{{ lab.title }}</strong>
            <small>{{ lab.description }}</small>
          </span>
          <span class="tag-row">
            <em v-for="tag in lab.tags" :key="tag">{{ tag }}</em>
          </span>
          <span class="lab-arrow">↗</span>
        </button>
      </main>

      <footer class="hub-footer">
        <span>Tip: swipe anywhere left to enter the chain stress test.</span>
        <span>The inspector in the corner exposes live nodes and edges.</span>
      </footer>
    </keep-alive>
  </OriginGesture>
</template>
