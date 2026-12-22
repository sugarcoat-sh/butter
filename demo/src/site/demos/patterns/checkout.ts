import { originView } from "@sugarcoat.sh/butter";
import { createBag } from "../kit/bag";
import BagScreen from "./BagScreen.vue";
import ConfirmScreen from "./ConfirmScreen.vue";
import PaymentScreen from "./PaymentScreen.vue";

export const bagView = () =>
  originView(BagScreen, undefined, { key: "bag", name: "Bag" });
export const paymentView = () =>
  originView(PaymentScreen, undefined, { key: "payment", name: "Payment" });
export const confirmView = () =>
  originView(ConfirmScreen, undefined, {
    key: "confirmation",
    name: "Confirmation",
  });

/** One order for all three screens; nothing in this demo changes it. */
export const bag = createBag();
