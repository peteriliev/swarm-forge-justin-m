import type { DeliveryDeps } from "./delivery";
import {
  EVENT_DELIVERY_FAILED,
  PAYMENT_REFUNDED,
  STATUS_DISPATCHED,
  STATUS_INACTIVE,
  STATUS_ON_HOLD,
  STATUS_UNDELIVERED,
} from "./market";
import type { DeliveryOrder, Subscription } from "./types";

/** Refunds a failed shipment once. Only a Dispatched, Paid order can fail; anything else is refused. */
export function failDelivery(order: DeliveryOrder, subscription: Subscription, deps: DeliveryDeps): boolean {
  if (order.status !== STATUS_DISPATCHED || order.payment !== "Paid" || !order.snapshot) {
    return false;
  }
  deps.capture.refund(order.id, order.snapshot.estimate.totalPence, order.token);
  deps.deliveries.save({ ...order, status: STATUS_UNDELIVERED, payment: PAYMENT_REFUNDED });
  deps.subscriptions.save(afterFailure(subscription));
  deps.outbox.append(EVENT_DELIVERY_FAILED);
  return true;
}

function afterFailure(subscription: Subscription): Subscription {
  if (subscription.cancelPending) {
    return { ...subscription, status: STATUS_INACTIVE, cancelPending: false };
  }
  return { ...subscription, status: STATUS_ON_HOLD };
}
