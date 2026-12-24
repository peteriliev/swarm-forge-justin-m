import { formatReference } from "../domain/ids";
import {
  DEFAULT_ON_HAND,
  ORDER_PREFIX,
  SUBSCRIPTION_PREFIX,
} from "../domain/market";
import { listPrice } from "../domain/flavours";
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
import type { Address, PaymentToken } from "../domain/types";
import { MODE_DECLINE, type ShopState } from "./state.server";

export type ShopClock = {
  now(): Date;
  set(instant: Date): void;
};

/** In-memory clock. Acceptance moves it through the test seam. */
export function createClock(state: ShopState): ShopClock {
  return {
    now() {
      return new Date(state.clock.getTime());
    },
    set(instant: Date) {
      state.clock = new Date(instant.getTime());
    },
  };
}

/** In-memory catalogue. Prices start at list and a seam can change them. */
export function createCatalogue(state: ShopState): CataloguePort {
  return {
    price(sku: string) {
      return { ...(state.prices.get(sku) ?? listPrice(sku)) };
    },
  };
}

/** In-memory stock. Every flavour is in stock until a seam sets it. */
export function createStock(state: ShopState): StockPort {
  return {
    available(sku: string) {
      return state.stock.get(sku) ?? DEFAULT_ON_HAND;
    },
  };
}

/** In-memory customer profile port. The subscription does not own these fields. */
export function createProfiles(state: ShopState): ProfilePort {
  return {
    save(profile) {
      state.profiles.set(profile.customerId, profile);
    },
    find(customerId) {
      return state.profiles.get(customerId);
    },
  };
}

const POSTCODE_DIRECTORY: Record<string, Address> = {
  N53TW: { line1: "16 Ravensdale Road", line2: "", city: "London", postcode: "N5 3TW" },
};

/** In-memory postcode directory. Its data is code, not a market setting. */
export function createPostcodes(): PostcodeDirectory {
  return {
    find(normalizedPostcode: string) {
      const found = POSTCODE_DIRECTORY[normalizedPostcode];
      return found ? { ...found } : undefined;
    },
  };
}

/** In-memory capture port. It approves or declines by the primed mode. */
export function createCapture(state: ShopState): PaymentCapturePort {
  return {
    count() {
      return state.captureLog.length;
    },
    refund(orderId: string, amountPence: number, _token: PaymentToken) {
      state.refundLog.push({ orderId, amountPence });
    },
    take(orderId: string, amountPence: number, token: PaymentToken) {
      state.captureLog.push(orderId);
      state.captureTokens.push(token);
      if (state.captureMode === MODE_DECLINE) {
        return { approved: false };
      }
      state.captureAmounts.push(amountPence);
      return { approved: true };
    },
  };
}

/** In-memory delivery-event queue. This slice does not enqueue. */
export function createDeliveryEvents(state: ShopState): DeliveryEventsPort {
  return {
    enqueue(name: string) {
      state.deliveryQueue.push(name);
    },
    pending() {
      return [...state.deliveryQueue];
    },
  };
}

/** In-memory outbox. It records a message and delivers nothing. */
export function createOutbox(state: ShopState): OutboxPort {
  return {
    append(name: string) {
      state.outbox.push(name);
    },
    names() {
      return [...state.outbox];
    },
  };
}

/** In-memory subscription store. */
export function createSubscriptions(state: ShopState): SubscriptionStore {
  return {
    save(subscription) {
      state.subscriptions.set(subscription.id, subscription);
    },
    list() {
      return [...state.subscriptions.values()];
    },
  };
}

/** In-memory delivery-order store. */
export function createDeliveries(state: ShopState): DeliveryStore {
  return {
    save(order) {
      state.deliveries.set(order.id, order);
    },
  };
}

/** Allocates SUB- and ORD- references from the process counters. */
export function createIds(state: ShopState): IdSource {
  return {
    nextSubscription() {
      return nextId(state, "subscription");
    },
    nextDelivery() {
      return nextId(state, "delivery");
    },
  };
}

function nextId(state: ShopState, kind: "subscription" | "delivery"): string {
  if (kind === "subscription") {
    const id = formatReference(SUBSCRIPTION_PREFIX, state.nextSubscription);
    state.nextSubscription = state.nextSubscription + 1;
    return id;
  }
  const id = formatReference(ORDER_PREFIX, state.nextOrder);
  state.nextOrder = state.nextOrder + 1;
  return id;
}
