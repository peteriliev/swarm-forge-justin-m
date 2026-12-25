import type { DeliveryDeps } from "./delivery";
import {
  EVENT_DELIVERY_FAILED,
  PAYMENT_REFUNDED,
  STATUS_DISPATCHED,
  STATUS_INACTIVE,
  STATUS_UNDELIVERED,
} from "./market";
import { onHold } from "./hold-timer";
import type { DeliveryOrder, Subscription } from "./types";

/** Refunds a failed shipment once. Only a Dispatched, Paid order can fail; anything else is refused. */
export function failDelivery(order: DeliveryOrder, subscription: Subscription, deps: DeliveryDeps): boolean {
  if (order.status !== STATUS_DISPATCHED || order.payment !== "Paid" || !order.snapshot) {
    return false;
  }
  deps.capture.refund(order.id, order.snapshot.estimate.totalPence, order.token);
  deps.deliveries.save({ ...order, status: STATUS_UNDELIVERED, payment: PAYMENT_REFUNDED });
  deps.subscriptions.save(afterFailure(subscription, deps.clock.now()));
  deps.outbox.append(EVENT_DELIVERY_FAILED);
  return true;
}

function afterFailure(subscription: Subscription, now: Date): Subscription {
  if (subscription.cancelPending) {
    return { ...subscription, status: STATUS_INACTIVE, cancelPending: false };
  }
  return onHold(subscription, now);
}
