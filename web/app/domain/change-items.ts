import {
  ERROR_NOT_EDITABLE,
  ERROR_OUT_OF_STOCK,
  EVENT_ORDER_CHANGED,
  STATUS_ACTIVE,
  STATUS_SCHEDULED,
  STICKS_SKU,
} from "./market";
import { editable, outOfStockSkus } from "./stock-hold";
import { mixEstimate, mixLines, validateMix, type Quantities } from "./mix";
import type { CataloguePort, DeliveryStore, OutboxPort, StockPort, SubscriptionStore } from "./ports";
import type { DeliveryOrder, OrderLine, Subscription } from "./types";

export type ChangeDeps = {
  catalogue: CataloguePort;
  stock: StockPort;
  subscriptions: SubscriptionStore;
  deliveries: DeliveryStore;
  outbox: OutboxPort;
};

export type ChangeResult = { ok: true } | { ok: false; error: string };

/** The paid cartons of a set of order lines. The cleaning sticks line is left out. */
export function standardQuantities(lines: readonly OrderLine[]): Quantities {
  return Object.fromEntries(
    lines.filter((line) => line.sku !== STICKS_SKU).map((line) => [line.sku, line.quantity]),
  );
}

/** Replaces the standard order's items. A Scheduled open order follows; a locked one does not. A held order is released. */
export function changeItems(
  subscription: Subscription,
  open: DeliveryOrder | undefined,
  types: readonly string[],
  quantities: Quantities,
  deps: ChangeDeps,
): ChangeResult {
  if (!editable(subscription, open)) {
    return { ok: false, error: ERROR_NOT_EDITABLE };
  }
  const error = validateMix(types, quantities, subscription.standardOrder.frequency);
  const price = deps.catalogue.price;
  const lines = mixLines(quantities, price);
  if (error) {
    return { ok: false, error };
  }
  if (outOfStockSkus(lines, deps.stock).length > 0) {
    return { ok: false, error: ERROR_OUT_OF_STOCK };
  }
  deps.subscriptions.save({
    ...subscription,
    status: STATUS_ACTIVE,
    holdStarted: undefined,
    standardOrder: { ...subscription.standardOrder, lines },
  });
  if (open?.status === STATUS_SCHEDULED) {
    deps.deliveries.save({ ...open, lines, estimate: mixEstimate(quantities, price), heldSkus: undefined });
  }
  deps.outbox.append(EVENT_ORDER_CHANGED);
  return { ok: true };
}
