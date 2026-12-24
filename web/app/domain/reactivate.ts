import {
  buildDelivery,
  buildProfile,
  buildSubscription,
  rejectCommand,
  type PlaceOrderCommand,
  type PlaceOrderDeps,
  type PlaceOrderResult,
} from "./place-order";
import {
  ERROR_NOT_EDITABLE,
  EVENT_REACTIVATED,
  REACTIVATE_REASON,
  STATUS_CANCELLED,
  STATUS_DELIVERED,
  STATUS_INACTIVE,
  STATUS_ON_HOLD,
} from "./market";
import { mixEstimate, mixLines } from "./mix";
import type { DeliveryOrder, Subscription } from "./types";

/** True for an Inactive or OnHold subscription: the only ones that can be reactivated. */
export function reactivatable(subscription: Subscription): boolean {
  return subscription.status === STATUS_INACTIVE || subscription.status === STATUS_ON_HOLD;
}

/** Makes the same subscription Active again from a fresh configuration and checkout. No capture. */
export function reactivateSubscription(
  existing: Subscription,
  orders: readonly DeliveryOrder[],
  command: PlaceOrderCommand,
  deps: PlaceOrderDeps,
): PlaceOrderResult {
  if (!reactivatable(existing)) {
    return { ok: false, error: ERROR_NOT_EDITABLE };
  }
  const error = rejectCommand(command);
  if (error) {
    return { ok: false, error };
  }
  for (const order of orders.filter(isOpen)) {
    deps.deliveries.save({ ...order, status: STATUS_CANCELLED, reason: REACTIVATE_REASON });
  }
  const lines = mixLines(command.quantities, deps.catalogue.price);
  const subscription = buildSubscription(command, existing.id, lines);
  const estimate = mixEstimate(command.quantities, deps.catalogue.price);
  const delivery = buildDelivery(command, subscription, deps.ids.nextDelivery(), estimate);
  const profile = buildProfile(command);
  deps.profiles.save(profile);
  deps.subscriptions.save(subscription);
  deps.deliveries.save(delivery);
  deps.outbox.append(EVENT_REACTIVATED);
  return { ok: true, subscription, delivery, profile };
}

function isOpen(order: DeliveryOrder): boolean {
  return order.status !== STATUS_DELIVERED && order.status !== STATUS_CANCELLED;
}
