import { originView } from "@sugarcoat.sh/butter";
import { bagView } from "./checkout";
import DrawerBase from "./DrawerBase.vue";
import SheetBase from "./SheetBase.vue";
import ZoomGrid from "./ZoomGrid.vue";

export const patterns = [
  {
    id: "sheet",
    label: "Sheet",
    title: "A sheet that knows when to let go",
    body: "The sheet rests connected over a page that's still mounted, scaled back and visible behind it. Drag its header down to dismiss it, or the list once that is at the top. Until then the same drag just scrolls, natively.",
    tip: "Drag the bag bar up. Scroll the list, then pull down from the top.",
    api: ["persistAtRest", ".from.scrollEdge()", "reverseChoreography()"],
    initial: () =>
      originView(SheetBase, undefined, { key: "home", name: "Home" }),
    code: `const sheetUp = defineOriginChoreography({
  persistAtRest: true,
  effects: ({ progress: p }) => ({
    source: { transform: \`scale(\${1 - p * 0.08})\`, opacity: 1 - p * 0.42 },
    target: { transform: \`translateY(\${(1 - p) * 100}%)\` },
  }),
});

// Inside the sheet: from its header, or from the top of its list.
const dismiss = gesture.from
  .scrollEdge(list, "top")
  .to.down()
  .navigate(() => back())
  .animate(reverseChoreography(sheetUp));`,
  },
  {
    id: "drawer",
    label: "Drawer",
    title: "Drawers that stay connected",
    body: "Opening rests at a partial pose: the page slides aside but stays visible, inert and mounted. Closing starts from exactly that pose, so there's no snap between the two. Progress is measured against the drawer's own width, so it stays glued to your finger.",
    tip: "Drag from the left edge, or tap the menu. Swipe it back, or tap the page.",
    api: ["persistAtRest", "to.right({ distance })", "exposed state"],
    initial: () =>
      originView(DrawerBase, undefined, { key: "home", name: "Home" }),
    code: `const openDrawer = defineOriginChoreography({
  persistAtRest: true,
  effects: ({ progress: p }) => ({
    source: { transform: \`translateX(\${p * 80}%) scale(\${1 - p * 0.08})\` },
    target: { transform: \`translateX(\${(p - 1) * 80}%)\` },
  }),
});

const open = gesture.from
  .left("12%")
  .to.right({ distance: ({ bounds }) => bounds.width * 0.8 })
  .navigate(() => forward(originView(Drawer)))
  .animate(openDrawer);`,
  },
  {
    id: "zoom",
    label: "Card zoom",
    title: "Grow a page out of a card",
    body: "A container transform built from transforms and opacity alone. The detail page is scaled so its photo lands exactly on the card you tapped, then grows to fill the screen. Drag down and it shrinks back into the same card, still under your finger.",
    tip: "Tap any pastry. Then drag the page down.",
    api: ["defineOriginChoreography()", "transform-only", "scrollEdge dismiss"],
    initial: () =>
      originView(ZoomGrid, undefined, { key: "menu", name: "Menu" }),
    code: `function zoomFrom(card, frameWidth) {
  const s = card.width / frameWidth;
  return defineOriginChoreography({
    measure: false,
    effects: ({ progress: p }) => {
      const scale = s + (1 - s) * p;
      return {
        source: { opacity: 1 - p * 0.6 },
        target: {
          transform: \`translate(\${card.left * (1 - p)}px, \${card.top * (1 - p)}px) scale(\${scale})\`,
          style: { transformOrigin: "0 0", "--reveal": p },
        },
      };
    },
  });
}`,
  },
  {
    id: "replace",
    label: "Slide to pay",
    title: "Some things wait until you let go",
    body: "Paying is a commitment, so this slider deliberately doesn't drive a transition. Nothing navigates while you drag, and letting go early springs the knob home. Release at the end and the screen performs a replace(): Payment is swapped for Confirmation, so Back goes straight to your bag.",
    tip: "Checkout, slide halfway and let go. Then pay for real, and go back.",
    api: ["replace()", "origin.perform()", 'data-origin-gesture="ignore"'],
    initial: bagView,
    code: `// An ordinary control: nothing navigates until the finger lifts.
function release() {
  if (knobX.value < travel * 0.92) return (knobX.value = 0);
  origin.perform(replace(originView(Confirmation), confirmPayment));
}

// Payment is gone from history, so this lands on the bag.
origin.perform(back(slideRight));`,
  },
] as const;

export type PatternId = (typeof patterns)[number]["id"];
