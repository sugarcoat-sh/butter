import {
  defineOriginChoreography,
  reverseChoreography,
} from "@sugarcoat.sh/butter";

const clamp01 = (value: number) => Math.min(1, Math.max(0, value));

/* Sheet ------------------------------------------------------------------- */

/**
 * A card sheet over a receding page. It rests connected (`persistAtRest`), so
 * the page stays visible, scaled back, behind the sheet.
 */
export const sheetUp = defineOriginChoreography({
  name: "sheet-up",
  persistAtRest: true,
  measure: false,
  commitThreshold: 0.3,
  spring: { stiffness: 340, damping: 34 },
  effects: ({ progress: p, overshoot }) => ({
    source: {
      transform: `translate3d(0, ${p * 14}px, 0) scale(${1 - p * 0.08})`,
      opacity: 1 - p * 0.42,
    },
    target: {
      // Past the top, the sheet resists like rubber.
      transform: `translate3d(0, calc(${(1 - p) * 100}% - ${Math.max(0, overshoot) * 40}px), 0)`,
    },
  }),
});

/** Closing retraces opening exactly, from the same resting pose. */
export const sheetDown = reverseChoreography(sheetUp, { name: "sheet-down" });

/* Drawer ------------------------------------------------------------------ */

export const DRAWER = 0.8;

export const openDrawer = defineOriginChoreography({
  name: "drawer-open",
  persistAtRest: true,
  measure: false,
  spring: { stiffness: 300, damping: 32 },
  effects: ({ progress: p }) => ({
    source: {
      transform: `translate3d(${p * DRAWER * 100}%, 0, 0) scale(${1 - p * 0.08})`,
      opacity: 1 - p * 0.25,
    },
    target: {
      transform: `translate3d(${(p - 1) * DRAWER * 100}%, 0, 0)`,
    },
  }),
});

export const closeDrawer = reverseChoreography(openDrawer, {
  name: "drawer-close",
});

/* Zoom from a card ---------------------------------------------------------- */

export interface Box {
  left: number;
  top: number;
  width: number;
}

/** Card corner radius in screen pixels, shared with the grid's CSS. */
export const CARD_RADIUS = 18;

/**
 * A container transform: the detail page grows out of the tapped card's photo.
 * The page is uniformly scaled so its square photo lands exactly on the card's
 * square photo; everything else on the page fades in through `--reveal`.
 */
export function zoomFrom(card: Box, frameWidth: number) {
  const s = card.width / frameWidth;
  return defineOriginChoreography({
    name: "zoom-from-card",
    measure: false,
    commitThreshold: 0.3,
    spring: { stiffness: 260, damping: 28 },
    effects: ({ progress: p }) => {
      const scale = s + (1 - s) * p;
      return {
        source: {
          transform: `scale(${1 - p * 0.06})`,
          opacity: 1 - p * 0.6,
        },
        target: {
          transform: `translate3d(${card.left * (1 - p)}px, ${card.top * (1 - p)}px, 0) scale(${scale})`,
          style: {
            transformOrigin: "0 0",
            "--reveal": clamp01((p - 0.2) / 0.6),
            "--radius": `${((1 - p) * CARD_RADIUS) / scale}px`,
          },
        },
      };
    },
  });
}

/* Payment confirmation ------------------------------------------------------ */

/**
 * Played programmatically once payment is committed (on release, never during
 * the slide): Confirmation rises into place as Payment falls away.
 */
export const confirmPayment = defineOriginChoreography({
  name: "confirm-payment",
  measure: false,
  spring: { stiffness: 220, damping: 26 },
  effects: ({ progress: p }) => ({
    source: {
      transform: `scale(${1 - p * 0.06})`,
      opacity: 1 - p,
    },
    target: {
      transform: `translate3d(0, ${(1 - p) * 8}%, 0) scale(${0.94 + p * 0.06})`,
      opacity: p,
    },
  }),
});
