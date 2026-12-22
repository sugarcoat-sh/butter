import {
  slideLeft,
  type OriginAction,
  type OriginContext,
  type OriginView,
  back,
  forward,
  slideRight,
} from "@sugarcoat.sh/butter";

/** Opens any page the way this app always does. */
export const push = (view: OriginView): OriginAction =>
  forward(view, slideLeft);

/** Goes back, unless this is the first page. */
export const pop = (context: OriginContext): OriginAction | null =>
  context.canGoBack ? back(slideRight) : null;
