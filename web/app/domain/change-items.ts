import {
  ERROR_NOT_EDITABLE,
  EVENT_ORDER_CHANGED,
  STATUS_ACTIVE,
  STATUS_SCHEDULED,
  STICKS_SKU,
} from "./market";
import { mixEstimate, mixLines, validateMix, type Quantities } from "./mix";
import type { CataloguePort, DeliveryStore, OutboxPort, SubscriptionStore } from "./ports";
import type { DeliveryOrder, OrderLine, Subscription } from "./types";

export type ChangeDeps = {
  catalogue: CataloguePort;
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

/** Replaces the standard order's items. A Scheduled open order follows; a locked one does not. */
export function changeItems(
  subscription: Subscription,
  open: DeliveryOrder | undefined,
  types: readonly string[],
  quantities: Quantities,
  deps: ChangeDeps,
): ChangeResult {
  if (subscription.status !== STATUS_ACTIVE) {
    return { ok: false, error: ERROR_NOT_EDITABLE };
  }
  const error = validateMix(types, quantities, subscription.standardOrder.frequency);
  if (error) {
    return { ok: false, error };
  }
  const price = deps.catalogue.price;
  const lines = mixLines(quantities, price);
  deps.subscriptions.save({
    ...subscription,
    standardOrder: { ...subscription.standardOrder, lines },
  });
  if (open?.status === STATUS_SCHEDULED) {
    deps.deliveries.save({ ...open, lines, estimate: mixEstimate(quantities, price) });
  }
  deps.outbox.append(EVENT_ORDER_CHANGED);
  return { ok: true };
}
