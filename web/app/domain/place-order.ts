import { firstDetailsError } from "./details";
import { mixEstimate, mixLines, validateTotal, type Quantities } from "./mix";
import {
  ERROR_ALREADY_SUBSCRIBED,
  ERROR_TERMS,
  EVENT_CONFIRMED,
  STATUS_ACTIVE,
  STATUS_SCHEDULED,
  TERMS_VERSION,
} from "./market";
import { hasSubscription } from "./subscription";
import type {
  CataloguePort,
  ClockPort,
  DeliveryStore,
  IdSource,
  OutboxPort,
  PaymentCapturePort,
  ProfilePort,
  SubscriptionStore,
} from "./ports";
import type {
  Address,
  CustomerProfile,
  DeliveryOrder,
  DeliveryWindow,
  Frequency,
  Estimate,
  OrderLine,
  PaymentToken,
  Subscription,
} from "./types";

export type PlaceOrderCommand = {
  customerId: string;
  fullName: string;
  phone: string;
  address: Address;
  token: PaymentToken;
  window: DeliveryWindow;
  quantities: Quantities;
  frequency: Frequency;
  termsVersion: string;
  marketingOptIn: boolean;
};

export type PlaceOrderDeps = {
  clock: ClockPort;
  project: (now: Date) => void;
  catalogue: CataloguePort;
  profiles: ProfilePort;
  subscriptions: SubscriptionStore;
  deliveries: DeliveryStore;
  outbox: OutboxPort;
  capture: PaymentCapturePort;
  ids: IdSource;
};

export type PlaceOrderResult =
  | { ok: true; subscription: Subscription; delivery: DeliveryOrder; profile: CustomerProfile }
  | { ok: false; error: string };

/** Creates one active subscription without capture, or refuses when one already exists. */
export function placeOrder(command: PlaceOrderCommand, deps: PlaceOrderDeps): PlaceOrderResult {
  deps.project(deps.clock.now());
  const existing = alreadySubscribed(command, deps);
  if (existing) {
    return existing;
  }
  const error = rejectCommand(command);
  if (error) {
    return { ok: false, error };
  }
  return commitOrder(command, deps);
}

function alreadySubscribed(
  command: PlaceOrderCommand,
  deps: PlaceOrderDeps,
): PlaceOrderResult | undefined {
  if (!hasSubscription(deps.subscriptions.list(), command.customerId)) {
    return undefined;
  }
  return { ok: false, error: ERROR_ALREADY_SUBSCRIBED };
}

/** Shared with reactivation. */
export function rejectCommand(command: PlaceOrderCommand): string | undefined {
  const detailsError = firstDetailsError(toDetails(command));
  if (detailsError) {
    return detailsError;
  }
  if (command.termsVersion !== TERMS_VERSION) {
    return ERROR_TERMS;
  }
  return validateTotal(command.frequency, command.quantities);
}

function toDetails(command: PlaceOrderCommand) {
  return {
    fullName: command.fullName,
    phone: command.phone,
    addressLine1: command.address.line1,
    addressLine2: command.address.line2,
    city: command.address.city,
    postcode: command.address.postcode,
  };
}

function commitOrder(command: PlaceOrderCommand, deps: PlaceOrderDeps): PlaceOrderResult {
  const estimate = mixEstimate(command.quantities, deps.catalogue.price);
  const lines = mixLines(command.quantities, deps.catalogue.price);
  const subscription = buildSubscription(command, deps.ids.nextSubscription(), lines);
  const delivery = buildDelivery(command, subscription, deps.ids.nextDelivery(), estimate);
  const profile = buildProfile(command);
  deps.profiles.save(profile);
  deps.subscriptions.save(subscription);
  deps.deliveries.save(delivery);
  deps.outbox.append(EVENT_CONFIRMED);
  return { ok: true, subscription, delivery, profile };
}

/** Shared with reactivation. */
export function buildSubscription(
  command: PlaceOrderCommand,
  id: string,
  lines: OrderLine[],
): Subscription {
  return {
    id,
    customerId: command.customerId,
    status: STATUS_ACTIVE,
    termsVersion: TERMS_VERSION,
    marketingOptIn: command.marketingOptIn,
    standardOrder: {
      frequency: command.frequency,
      lines: copyLines(lines),
      window: copyWindow(command.window),
    },
  };
}

/** Shared with reactivation. */
export function buildDelivery(
  command: PlaceOrderCommand,
  subscription: Subscription,
  id: string,
  estimate: Estimate,
): DeliveryOrder {
  return {
    id,
    subscriptionId: subscription.id,
    customerId: command.customerId,
    status: STATUS_SCHEDULED,
    lines: copyLines(subscription.standardOrder.lines),
    window: copyWindow(subscription.standardOrder.window),
    standardWindow: copyWindow(subscription.standardOrder.window),
    frequency: subscription.standardOrder.frequency,
    estimate: { ...estimate },
    shipTo: copyAddress(command.address),
    phone: command.phone,
    billingAddress: copyAddress(command.address),
    token: copyToken(command.token),
  };
}

/** Shared with reactivation. */
export function buildProfile(command: PlaceOrderCommand): CustomerProfile {
  return {
    customerId: command.customerId,
    fullName: command.fullName,
    phone: command.phone,
    shipTo: copyAddress(command.address),
    billingAddress: copyAddress(command.address),
    token: copyToken(command.token),
  };
}

function copyLines(lines: OrderLine[]): OrderLine[] {
  return lines.map((line) => ({ ...line }));
}

function copyWindow(window: DeliveryWindow): DeliveryWindow {
  return {
    start: { ...window.start },
    end: { ...window.end },
    cutoff: { ...window.cutoff },
  };
}

function copyAddress(address: Address): Address {
  return {
    line1: address.line1,
    line2: address.line2,
    city: address.city,
    postcode: address.postcode,
  };
}

function copyToken(token: PaymentToken): PaymentToken {
  return { ...token };
}
