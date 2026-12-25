import {
  EVENT_DELIVERED,
  EVENT_DISPATCH,
  EVENT_DISPATCHED_MESSAGE,
  EVENT_FAILED,
  STATUS_DELIVERED,
  STATUS_CANCELLED,
  STATUS_DISPATCHED,
  STATUS_UNDELIVERED,
  STATUS_INACTIVE,
  STATUS_PAUSED,
  STATUS_PROCESSING,
  STATUS_SCHEDULED,
} from "./market";
import { failDelivery } from "./failed-delivery";
import { mixEstimate, mixLines } from "./mix";
import { nextWindow } from "./offer";
import type {
  CataloguePort,
  DeliveryEventsPort,
  ClockPort,
  DeliveryStore,
  IdSource,
  OutboxPort,
  PaymentCapturePort,
  ProfilePort,
  SubscriptionStore,
} from "./ports";
import type { CustomerProfile, DeliveryOrder, DeliveryWindow, Subscription } from "./types";

export type DeliveryEvent = typeof EVENT_DISPATCH | typeof EVENT_DELIVERED | typeof EVENT_FAILED;

export type DeliveryDeps = {
  catalogue: CataloguePort;
  profiles: ProfilePort;
  deliveries: DeliveryStore;
  outbox: OutboxPort;
  events: DeliveryEventsPort;
  ids: IdSource;
  subscriptions: SubscriptionStore;
  capture: Pick<PaymentCapturePort, "refund">;
  clock: ClockPort;
};

/** Reads a delivery event name, or undefined when it is not one. */
export function parseDeliveryEvent(value: string): DeliveryEvent | undefined {
  return [EVENT_DISPATCH, EVENT_DELIVERED, EVENT_FAILED].find((event) => event === value);
}

/** Dispatches a paid, processing order. Any other order is refused with undefined. */
export function dispatchOrder(order: DeliveryOrder): DeliveryOrder | undefined {
  if (order.status !== STATUS_PROCESSING || order.payment !== "Paid") {
    return undefined;
  }
  return { ...order, status: STATUS_DISPATCHED };
}

/** Confirms delivery of a dispatched order. Any other order is refused with undefined. */
export function confirmDelivery(order: DeliveryOrder): DeliveryOrder | undefined {
  if (order.status !== STATUS_DISPATCHED) {
    return undefined;
  }
  return { ...order, status: STATUS_DELIVERED };
}

/** Applies one delivery event to the open order. Returns false when it is refused. */
export function applyDeliveryEvent(
  event: DeliveryEvent,
  order: DeliveryOrder,
  subscription: Subscription,
  deps: DeliveryDeps,
): boolean {
  if (event === EVENT_DISPATCH) {
    return applyDispatch(order, deps);
  }
  if (event === EVENT_FAILED) {
    return failDelivery(order, subscription, deps);
  }
  return applyDelivered(order, subscription, deps);
}

function applyDispatch(order: DeliveryOrder, deps: DeliveryDeps): boolean {
  const sent = dispatchOrder(order);
  if (!sent) {
    return false;
  }
  deps.deliveries.save(sent);
  deps.events.enqueue(EVENT_DISPATCH);
  deps.outbox.append(EVENT_DISPATCHED_MESSAGE);
  return true;
}

function applyDelivered(
  order: DeliveryOrder,
  subscription: Subscription,
  deps: DeliveryDeps,
): boolean {
  const delivered = confirmDelivery(order);
  const profile = deps.profiles.find(order.customerId);
  if (!delivered || !profile) {
    return false;
  }
  deps.deliveries.save(delivered);
  afterDelivery(delivered, subscription, profile, deps);
  return true;
}

function afterDelivery(
  delivered: DeliveryOrder,
  subscription: Subscription,
  profile: CustomerProfile,
  deps: DeliveryDeps,
): void {
  if (subscription.cancelPending) {
    deps.subscriptions.save({ ...subscription, status: STATUS_INACTIVE, cancelPending: false });
    return;
  }
  if (subscription.status !== STATUS_PAUSED) {
    deps.deliveries.save(nextOrder(delivered, subscription, profile, deps));
  }
}

function nextOrder(
  delivered: DeliveryOrder,
  subscription: Subscription,
  profile: CustomerProfile,
  deps: DeliveryDeps,
): DeliveryOrder {
  return buildScheduled(followingOf(delivered, subscription), subscription, profile, deps);
}

function followingOf(delivered: DeliveryOrder, subscription: Subscription): DeliveryWindow {
  if (delivered.nextWindow) {
    return delivered.nextWindow;
  }
  return nextWindow(delivered.standardWindow, subscription.standardOrder.frequency);
}

/** Builds a Scheduled order for a window from the standard order, the profile and current prices. */
export function buildScheduled(
  window: DeliveryWindow,
  subscription: Subscription,
  profile: CustomerProfile,
  deps: DeliveryDeps,
): DeliveryOrder {
  const quantities = Object.fromEntries(
    subscription.standardOrder.lines.map((line) => [line.sku, line.quantity]),
  );
  const price = deps.catalogue.price;
  return {
    id: deps.ids.nextDelivery(),
    subscriptionId: subscription.id,
    customerId: subscription.customerId,
    status: STATUS_SCHEDULED,
    lines: mixLines(quantities, price),
    window,
    standardWindow: window,
    frequency: subscription.standardOrder.frequency,
    estimate: mixEstimate(quantities, price),
    shipTo: { ...profile.shipTo },
    phone: profile.phone,
    billingAddress: { ...profile.billingAddress },
    token: { ...profile.token },
  };
}

/** True for an order that is not yet closed: not Delivered, Cancelled or Undelivered. */
export function isOpenOrder(order: DeliveryOrder): boolean {
  return ![STATUS_DELIVERED, STATUS_CANCELLED, STATUS_UNDELIVERED].some((closed) => closed === order.status);
}
