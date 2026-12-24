import { flavourBySku } from "../domain/flavours";
import { FREQUENCY_MONTHLY, INITIAL_SEQUENCE, PRODUCT_HEETS, RESET_INSTANT } from "../domain/market";
import { defaultQuantities, pruneQuantities, type Quantities } from "../domain/mix";
import type {
  Address,
  Frequency,
  CustomerProfile,
  DeliveryOrder,
  DeliveryWindow,
  PaymentToken,
  Subscription,
} from "../domain/types";

export type Draft = {
  customerId: string;
  types?: string[];
  frequency?: Frequency;
  quantities?: Quantities;
  window?: DeliveryWindow;
  fullName?: string;
  phone?: string;
  address?: Address;
  token?: PaymentToken;
};

export type ShopState = {
  clock: Date;
  projectedAt: string;
  profiles: Map<string, CustomerProfile>;
  drafts: Map<string, Draft>;
  subscriptions: Map<string, Subscription>;
  deliveries: Map<string, DeliveryOrder>;
  stock: Map<string, number>;
  outbox: string[];
  captureLog: string[];
  deliveryQueue: string[];
  nextSubscription: number;
  nextOrder: number;
};

/** Creates empty in-memory shop state with the reset clock. */
export function createState(): ShopState {
  return {
    clock: new Date(RESET_INSTANT),
    projectedAt: "",
    profiles: new Map(),
    drafts: new Map(),
    subscriptions: new Map(),
    deliveries: new Map(),
    stock: new Map(),
    outbox: [],
    captureLog: [],
    deliveryQueue: [],
    nextSubscription: INITIAL_SEQUENCE,
    nextOrder: INITIAL_SEQUENCE,
  };
}

/** Clears profiles, drafts, orders, the outbox, and the capture log. */
export function resetState(state: ShopState): void {
  const fresh = createState();
  state.clock = fresh.clock;
  state.projectedAt = fresh.projectedAt;
  state.profiles = fresh.profiles;
  state.drafts = fresh.drafts;
  state.subscriptions = fresh.subscriptions;
  state.deliveries = fresh.deliveries;
  state.stock = fresh.stock;
  state.outbox = fresh.outbox;
  state.captureLog = fresh.captureLog;
  state.deliveryQueue = fresh.deliveryQueue;
  state.nextSubscription = fresh.nextSubscription;
  state.nextOrder = fresh.nextOrder;
}

/** Returns the customer's configurator draft, creating it on first use. */
export function ensureDraft(state: ShopState, customerId: string): Draft {
  const existing = state.drafts.get(customerId);
  if (existing) {
    return existing;
  }
  const created: Draft = { customerId };
  state.drafts.set(customerId, created);
  return created;
}

/** Finds the subscription for a fixture customer, if one exists. */
export function findSubscription(
  state: ShopState,
  customerId: string | undefined,
): Subscription | undefined {
  if (!customerId) {
    return undefined;
  }
  for (const subscription of state.subscriptions.values()) {
    if (subscription.customerId === customerId) {
      return subscription;
    }
  }
  return undefined;
}

/** Finds a subscription by its reference. */
export function findSubscriptionById(state: ShopState, id: string): Subscription | undefined {
  return state.subscriptions.get(id);
}

/** Finds the delivery order copied for a subscription. */
export function findDelivery(state: ShopState, subscriptionId: string): DeliveryOrder | undefined {
  for (const order of state.deliveries.values()) {
    if (order.subscriptionId === subscriptionId) {
      return order;
    }
  }
  return undefined;
}

/** The product types on the draft. HEETS is the entry default. */
export function draftTypes(draft: Draft | undefined): string[] {
  return draft?.types ?? [PRODUCT_HEETS];
}

/** The draft cartons for the selected types. Amber x2 is the entry default. */
export function draftQuantities(draft: Draft | undefined): Quantities {
  return pruneQuantities(draftTypes(draft), draft?.quantities ?? defaultQuantities());
}

/** Overrides the on-hand stock of a known sku. Returns false for an unknown sku. */
export function setStock(state: ShopState, sku: string, onHand: number): boolean {
  if (!flavourBySku(sku)) {
    return false;
  }
  state.stock.set(sku, onHand);
  return true;
}

/** The draft cadence. Once a month is the entry default. */
export function draftFrequency(draft: Draft | undefined): Frequency {
  return draft?.frequency ?? FREQUENCY_MONTHLY;
}
