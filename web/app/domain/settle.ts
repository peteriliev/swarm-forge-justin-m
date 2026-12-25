import { EVENT_PAYMENT_FAILED, STATUS_PROCESSING } from "./market";
import { mixEstimate, mixLines } from "./mix";
import { onHold } from "./hold-timer";
import type { CataloguePort, ClockPort, OutboxPort, PaymentCapturePort } from "./ports";
import type { DeliveryOrder, PriceSnapshot, Subscription } from "./types";

export type SettleDeps = {
  catalogue: CataloguePort;
  capture: PaymentCapturePort;
  outbox: OutboxPort;
  clock: ClockPort;
};

export type Settled = {
  order: DeliveryOrder;
  subscription: Subscription;
};

/** Re-rates a newly processing order, captures once, and holds the subscription on a decline. */
export function settleOrder(
  order: DeliveryOrder,
  subscription: Subscription,
  deps: SettleDeps,
): Settled {
  if (order.status !== STATUS_PROCESSING || order.payment) {
    return { order, subscription };
  }
  const snapshot = snapshotOf(order, deps.catalogue);
  const result = deps.capture.take(order.id, snapshot.estimate.totalPence, order.token);
  if (result.approved) {
    return { order: { ...order, snapshot, payment: "Paid" }, subscription };
  }
  deps.outbox.append(EVENT_PAYMENT_FAILED);
  return {
    order: { ...order, snapshot, payment: "Declined" },
    subscription: onHold(subscription, deps.clock.now()),
  };
}

function snapshotOf(order: DeliveryOrder, catalogue: CataloguePort): PriceSnapshot {
  const quantities = Object.fromEntries(order.lines.map((line) => [line.sku, line.quantity]));
  return {
    lines: mixLines(quantities, catalogue.price),
    estimate: mixEstimate(quantities, catalogue.price),
  };
}
