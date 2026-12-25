import type { DeliveryDeps } from "../domain/delivery";
import { lockIfDue } from "../domain/lock";
import { tickHold } from "../domain/hold-timer";
import { guardStock } from "../domain/stock-hold";
import { settleOrder } from "../domain/settle";
import type { DeliveryOrder } from "../domain/types";
import { projectSubscription } from "../domain/project";
import type { PlaceOrderDeps } from "../domain/place-order";
import {
  createCapture,
  createCatalogue,
  createClock,
  createDeliveries,
  createDeliveryEvents,
  createIds,
  createOutbox,
  createPostcodes,
  createProfiles,
  createStock,
  createSubscriptions,
  type ShopClock,
} from "./adapters.server";
import type {
  CataloguePort,
  DeliveryEventsPort,
  DeliveryStore,
  IdSource,
  OutboxPort,
  PaymentCapturePort,
  PostcodeDirectory,
  ProfilePort,
  StockPort,
  SubscriptionStore,
} from "../domain/ports";
import { createState, listOrders, type ShopState } from "./state.server";

const ROOT_KEY = "__iqosSubscriptionsShop";

export type Shop = {
  state: ShopState;
  clock: ShopClock;
  catalogue: CataloguePort;
  stock: StockPort;
  profiles: ProfilePort;
  postcodes: PostcodeDirectory;
  capture: PaymentCapturePort;
  deliveryEvents: DeliveryEventsPort;
  outbox: OutboxPort;
  subscriptions: SubscriptionStore;
  deliveries: DeliveryStore;
  ids: IdSource;
};

type GlobalBag = typeof globalThis & { [ROOT_KEY]?: Shop };

/** Returns the one in-memory composition root for this process. */
export function getShop(): Shop {
  const bag = globalThis as GlobalBag;
  const existing = bag[ROOT_KEY];
  if (existing) {
    return existing;
  }
  const created = createShop();
  bag[ROOT_KEY] = created;
  return created;
}

/** Projects subscriptions to the clock, then locks and settles each due delivery order. */
export function projectNow(shop: Shop): void {
  const now = shop.clock.now();
  shop.state.projectedAt = now.toISOString();
  for (const [id, subscription] of shop.state.subscriptions) {
    shop.state.subscriptions.set(id, projectSubscription(subscription, now));
  }
  tickHolds(shop, now);
  for (const [id, order] of shop.state.deliveries) {
    guardDelivery(shop, order, now);
    settleDelivery(shop, id, lockIfDue(shop.state.deliveries.get(id) ?? order, now));
  }
}

function tickHolds(shop: Shop, now: Date): void {
  for (const subscription of [...shop.state.subscriptions.values()]) {
    tickHold(subscription, listOrders(shop.state, subscription.id), now, deliveryDeps(shop));
  }
}

function guardDelivery(shop: Shop, order: DeliveryOrder, now: Date): void {
  const subscription = shop.state.subscriptions.get(order.subscriptionId);
  if (subscription) {
    guardStock(order, subscription, now, { ...deliveryDeps(shop), stock: shop.stock });
  }
}

function settleDelivery(shop: Shop, id: string, order: DeliveryOrder): void {
  const subscription = shop.state.subscriptions.get(order.subscriptionId);
  if (!subscription) {
    shop.state.deliveries.set(id, order);
    return;
  }
  const settled = settleOrder(order, subscription, shop);
  shop.state.deliveries.set(id, settled.order);
  shop.state.subscriptions.set(subscription.id, settled.subscription);
}

/** Adapts the composition root to the delivery-event use case. */
export function deliveryDeps(shop: Shop): DeliveryDeps {
  return {
    catalogue: shop.catalogue,
    profiles: shop.profiles,
    deliveries: shop.deliveries,
    outbox: shop.outbox,
    events: shop.deliveryEvents,
    ids: shop.ids,
    subscriptions: shop.subscriptions,
    capture: shop.capture,
    clock: shop.clock,
  };
}

/** Adapts the composition root to the place-order use case. */
export function placeOrderDeps(shop: Shop): PlaceOrderDeps {
  return {
    clock: shop.clock,
    project: () => {
      projectNow(shop);
    },
    catalogue: shop.catalogue,
    profiles: shop.profiles,
    subscriptions: shop.subscriptions,
    deliveries: shop.deliveries,
    outbox: shop.outbox,
    capture: shop.capture,
    ids: shop.ids,
  };
}

function createShop(): Shop {
  const state = createState();
  return {
    state,
    clock: createClock(state),
    catalogue: createCatalogue(state),
    stock: createStock(state),
    profiles: createProfiles(state),
    postcodes: createPostcodes(),
    capture: createCapture(state),
    deliveryEvents: createDeliveryEvents(state),
    outbox: createOutbox(state),
    subscriptions: createSubscriptions(state),
    deliveries: createDeliveries(state),
    ids: createIds(state),
  };
}
