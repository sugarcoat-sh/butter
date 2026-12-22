import { computed, reactive } from "vue";
import { pastries } from "./data";

const SERVICE = 0.8;

/** The demo order. Its count and totals follow the quantities in `lines`. */
export function createBag() {
  const lines = reactive([
    { item: pastries[0]!, quantity: 2 },
    { item: pastries[1]!, quantity: 1 },
    { item: pastries[3]!, quantity: 1 },
  ]);
  const count = computed(() =>
    lines.reduce((sum, line) => sum + line.quantity, 0),
  );
  const subtotal = computed(() =>
    lines.reduce((sum, line) => sum + line.item.price * line.quantity, 0),
  );
  const service = computed(() => (count.value ? SERVICE : 0));
  const total = computed(() => subtotal.value + service.value);
  return reactive({ lines, count, subtotal, service, total });
}

export type Bag = ReturnType<typeof createBag>;
