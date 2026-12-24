import { lockIfDue } from "../domain/lock";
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
  ProfilePort,
  StockPort,
  SubscriptionStore,
} from "../domain/ports";
import { createState, type ShopState } from "./state.server";

const ROOT_KEY = "__iqosSubscriptionsShop";

export type Shop = {
  state: ShopState;
  clock: ShopClock;
  catalogue: CataloguePort;
  stock: StockPort;
  profiles: ProfilePort;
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

/** Projects every subscription to the clock and changes no status in this slice. */
export function projectNow(shop: Shop): void {
  const now = shop.clock.now();
  shop.state.projectedAt = now.toISOString();
  for (const [id, subscription] of shop.state.subscriptions) {
    shop.state.subscriptions.set(id, projectSubscription(subscription, now));
  }
  for (const [id, order] of shop.state.deliveries) {
    shop.state.deliveries.set(id, lockIfDue(order, now));
  }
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
    catalogue: createCatalogue(),
    stock: createStock(state),
    profiles: createProfiles(state),
    capture: createCapture(state),
    deliveryEvents: createDeliveryEvents(state),
    outbox: createOutbox(state),
    subscriptions: createSubscriptions(state),
    deliveries: createDeliveries(state),
    ids: createIds(state),
  };
}
