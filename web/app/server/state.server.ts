import type { ScheduleChanges } from "../domain/change-schedule";
import { FLAVOURS, flavourBySku, listPrice } from "../domain/flavours";
import { isOpenOrder } from "../domain/delivery";
import { FREQUENCY_MONTHLY, INITIAL_SEQUENCE, PRODUCT_HEETS, RESET_INSTANT } from "../domain/market";
import { defaultQuantities, pruneQuantities, type Quantities } from "../domain/mix";
import type {
  Address,
  Frequency,
  CustomerProfile,
  DeliveryOrder,
  DeliveryWindow,
  CardToken,
  PaymentToken,
  Subscription,
  UnitPrice,
} from "../domain/types";


export const MODE_APPROVE = "approve";
export const MODE_DECLINE = "decline";
export type CaptureMode = typeof MODE_APPROVE | typeof MODE_DECLINE;

export type Draft = {
  customerId: string;
  types?: string[];
  frequency?: Frequency;
  quantities?: Quantities;
  window?: DeliveryWindow;
  fullName?: string;
  phone?: string;
  address?: Address;
  token?: CardToken;
  reactivating?: boolean;
};

export type EditDraft = {
  types: string[];
  quantities: Quantities;
};

export type ChangeDraft = {
  frequency: Frequency;
  types: string[];
  quantities: Quantities;
  start: string;
};

export type DetailsChange = "address" | "payment";

export type ShopState = {
  clock: Date;
  projectedAt: string;
  profiles: Map<string, CustomerProfile>;
  drafts: Map<string, Draft>;
  editDrafts: Map<string, EditDraft>;
  changeDrafts: Map<string, ChangeDraft>;
  changeResults: Map<string, ScheduleChanges>;
  subscriptions: Map<string, Subscription>;
  deliveries: Map<string, DeliveryOrder>;
  stock: Map<string, number>;
  outbox: string[];
  captureLog: string[];
  captureAmounts: number[];
  captureTokens: PaymentToken[];
  refundLog: { orderId: string; amountPence: number }[];
  detailsChanges: Map<string, DetailsChange>;
  reactivated: Set<string>;
  captureMode: CaptureMode;
  prices: Map<string, UnitPrice>;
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
    editDrafts: new Map(),
    changeDrafts: new Map(),
    changeResults: new Map(),
    subscriptions: new Map(),
    deliveries: new Map(),
    stock: new Map(),
    outbox: [],
    captureLog: [],
    captureAmounts: [],
    captureTokens: [],
    refundLog: [],
    detailsChanges: new Map(),
    reactivated: new Set(),
    captureMode: MODE_APPROVE,
    prices: new Map(FLAVOURS.map((flavour) => [flavour.sku, listPrice(flavour.sku)])),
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
  state.editDrafts = fresh.editDrafts;
  state.changeDrafts = fresh.changeDrafts;
  state.changeResults = fresh.changeResults;
  state.subscriptions = fresh.subscriptions;
  state.deliveries = fresh.deliveries;
  state.stock = fresh.stock;
  state.outbox = fresh.outbox;
  state.captureLog = fresh.captureLog;
  state.captureAmounts = fresh.captureAmounts;
  state.captureTokens = fresh.captureTokens;
  state.refundLog = fresh.refundLog;
  state.detailsChanges = fresh.detailsChanges;
  state.reactivated = fresh.reactivated;
  state.captureMode = fresh.captureMode;
  state.prices = fresh.prices;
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

/** Finds the open delivery order of a subscription: not Delivered and not Cancelled. */
export function findDelivery(state: ShopState, subscriptionId: string): DeliveryOrder | undefined {
  return listOrders(state, subscriptionId).find(isOpenOrder);
}

/** Lists a subscription's delivery orders in creation order. */
export function listOrders(state: ShopState, subscriptionId: string): DeliveryOrder[] {
  return [...state.deliveries.values()].filter((order) => order.subscriptionId === subscriptionId);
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
  return setForSku(state.stock, sku, onHand);
}

/** The draft cadence. Once a month is the entry default. */
export function draftFrequency(draft: Draft | undefined): Frequency {
  return draft?.frequency ?? FREQUENCY_MONTHLY;
}

/** Sets how the next captures answer. Returns false for an unknown mode. */
export function setCaptureMode(state: ShopState, mode: string): boolean {
  if (mode !== MODE_APPROVE && mode !== MODE_DECLINE) {
    return false;
  }
  state.captureMode = mode;
  return true;
}

/** Overrides the catalogue price of a known sku. Returns false for an unknown sku. */
export function setPrice(state: ShopState, sku: string, price: UnitPrice): boolean {
  return setForSku(state.prices, sku, price);
}

function setForSku<T>(target: Map<string, T>, sku: string, value: T): boolean {
  if (!flavourBySku(sku)) {
    return false;
  }
  target.set(sku, value);
  return true;
}
