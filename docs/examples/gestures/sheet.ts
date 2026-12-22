import {
  defineOriginChoreography,
  reverseChoreography,
} from "@sugarcoat.sh/butter";

export const openSheet = defineOriginChoreography({
  // Keep the page visible behind the open sheet.
  persistAtRest: true,
  effects: ({ progress }) => ({
    source: {
      transform: `scale(${1 - progress * 0.08})`,
      opacity: 1 - progress * 0.4,
    },
    target: { transform: `translateY(${(1 - progress) * 100}%)` },
  }),
});

export const closeSheet = reverseChoreography(openSheet);
