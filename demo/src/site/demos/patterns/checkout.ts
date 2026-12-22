import { originView } from "@sugarcoat.sh/butter";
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

export const bag = [
  { id: 0, quantity: 2 },
  { id: 1, quantity: 1 },
  { id: 3, quantity: 1 },
];
export const TOTAL = "$14.50";
