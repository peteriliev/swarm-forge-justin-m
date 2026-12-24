import { INITIAL_SEQUENCE, RESET_INSTANT } from "../domain/market";
import type {
  Address,
  CustomerProfile,
  DeliveryOrder,
  DeliveryWindow,
  PaymentToken,
  Subscription,
} from "../domain/types";

export type Draft = {
  customerId: string;
  product?: string;
  frequency?: "monthly";
  flavour?: string;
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
