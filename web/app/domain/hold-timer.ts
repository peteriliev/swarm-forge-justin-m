import { daysBetween, londonCivilDate } from "./civil-date";
import type { DeliveryDeps } from "./delivery";
import {
  HOLD_DAYS,
  HOLD_EXPIRED,
  STATUS_CANCELLED,
  STATUS_INACTIVE,
  STATUS_ON_HOLD,
} from "./market";
import { isOpenOrder } from "./delivery";
import type { DeliveryOrder, Subscription } from "./types";

export type HoldDeps = Pick<DeliveryDeps, "deliveries" | "subscriptions" | "outbox">;

/** The subscription on hold. A hold that is already running keeps its start; a new one starts now. */
export function onHold(subscription: Subscription, now: Date, since?: string): Subscription {
  return { ...subscription, status: STATUS_ON_HOLD, holdStarted: startedAt(since, now) };
}

/** Stamps an OnHold subscription that has no start, or ends a hold that has run 90 London days. */
export function tickHold(
  subscription: Subscription,
  orders: readonly DeliveryOrder[],
  now: Date,
  deps: HoldDeps,
): void {
  if (subscription.status !== STATUS_ON_HOLD) {
    return;
  }
  if (!subscription.holdStarted) {
    deps.subscriptions.save({ ...subscription, holdStarted: now.toISOString() });
    return;
  }
  if (heldDays(subscription.holdStarted, now) >= HOLD_DAYS) {
    expire(subscription, orders, deps);
  }
}

function startedAt(since: string | undefined, now: Date): string {
  if (since) {
    return since;
  }
  return now.toISOString();
}

function heldDays(started: string, now: Date): number {
  return daysBetween(londonCivilDate(new Date(started)), londonCivilDate(now));
}

function expire(subscription: Subscription, orders: readonly DeliveryOrder[], deps: HoldDeps): void {
  for (const order of orders.filter(isOpenOrder)) {
    deps.deliveries.save({ ...order, status: STATUS_CANCELLED, reason: HOLD_EXPIRED });
  }
  deps.subscriptions.save({
    ...subscription,
    status: STATUS_INACTIVE,
    holdStarted: undefined,
    cancelPending: false,
    endReason: HOLD_EXPIRED,
  });
  deps.outbox.append(HOLD_EXPIRED);
}
