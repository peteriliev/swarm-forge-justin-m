import { addressError, type AddressDeps } from "./change-address";
import { addCalendarDays, daysBetween } from "./civil-date";
import { tokeniseCard } from "./card";
import {
  ERROR_CARD,
  ERROR_NEED_PAYMENT,
  EVENT_PAYMENT_CHANGED,
  LAST_DAY_OFFSET,
  METHOD_CARD,
  METHOD_DIRECT_DEBIT,
  METHOD_NONE,
  METHOD_PAYPAL,
  STATUS_ACTIVE,
  STATUS_INACTIVE,
  STATUS_SCHEDULED,
  WARNING_DAYS,
} from "./market";
import type {
  Address,
  CardToken,
  CivilDate,
  CustomerProfile,
  DeliveryOrder,
  PaymentToken,
  SubscriptionStatus,
} from "./types";

export type PaymentInput = { method: string; pan: string; expiryMonth: string; expiryYear: string };

export type BillingInput = Address & { country: string };

export type PaymentResult = { ok: true } | { ok: false; error: string };

const MONTH_PAD = 2;
const NO_METHOD_TEXT = "No payment method stored";
const NEXT_MONTH = 1;
const FIRST_DAY = 1;

/** Stores the chosen method on the profile. A Scheduled open order follows; a locked one does not. */
export function changePaymentMethod(
  profile: CustomerProfile,
  open: DeliveryOrder | undefined,
  input: PaymentInput,
  deps: AddressDeps,
  now: Date,
): PaymentResult {
  const token = tokenFor(input, now);
  if (!token) {
    return { ok: false, error: ERROR_CARD };
  }
  storeToken(profile, open, token, deps);
  return { ok: true };
}

/** Clears the stored method. Only an Inactive subscription may do this. */
export function removePaymentMethod(
  profile: CustomerProfile,
  open: DeliveryOrder | undefined,
  status: SubscriptionStatus,
  deps: AddressDeps,
): PaymentResult {
  if (status !== STATUS_INACTIVE) {
    return { ok: false, error: ERROR_NEED_PAYMENT };
  }
  if (!isNone(profile.token)) {
    storeToken(profile, open, { method: METHOD_NONE }, deps);
  }
  return { ok: true };
}

/** Replaces the billing address. A Scheduled open order follows; a locked one does not. */
export function changeBillingAddress(
  profile: CustomerProfile,
  open: DeliveryOrder | undefined,
  input: BillingInput,
  deps: AddressDeps,
): PaymentResult {
  const error = addressError(input, input.country);
  if (error) {
    return { ok: false, error };
  }
  const billingAddress = billingOf(input);
  deps.profiles.save({ ...profile, billingAddress });
  if (open?.status === STATUS_SCHEDULED) {
    deps.deliveries.save({ ...open, billingAddress });
  }
  deps.outbox.append(EVENT_PAYMENT_CHANGED);
  return { ok: true };
}

/** The method as shown to the customer. */
export function describeToken(token: PaymentToken): string {
  if (isCard(token)) {
    return `${token.brand} ending ${token.last4}, expires ${cardExpiry(token)}`;
  }
  if (isNone(token)) {
    return NO_METHOD_TEXT;
  }
  return token.method;
}

/** The method as the observe seam shows it: brand and last 4, the method name, or None. */
export function observeToken(token: PaymentToken): string {
  if (isCard(token)) {
    return `${token.brand} ${token.last4}`;
  }
  return token.method;
}

/** True from 30 days before the last day of the card's expiry month while the subscription is Active. */
export function expiryWarning(token: PaymentToken, status: SubscriptionStatus, today: CivilDate): boolean {
  if (!isCard(token) || status !== STATUS_ACTIVE) {
    return false;
  }
  const monthEnd = lastDayOf(token.expiryYear, token.expiryMonth);
  return daysBetween(addCalendarDays(monthEnd, -WARNING_DAYS), today) >= 0;
}

function lastDayOf(year: number, month: number): CivilDate {
  return addCalendarDays({ year, month: month + NEXT_MONTH, day: FIRST_DAY }, LAST_DAY_OFFSET);
}

function cardExpiry(token: CardToken): string {
  return `${String(token.expiryMonth).padStart(MONTH_PAD, "0")}/${token.expiryYear}`;
}

function isCard(token: PaymentToken): token is CardToken {
  return "brand" in token;
}

function isNone(token: PaymentToken): boolean {
  return !isCard(token) && token.method === METHOD_NONE;
}

function tokenFor(input: PaymentInput, now: Date): PaymentToken | undefined {
  if (input.method === METHOD_PAYPAL || input.method === METHOD_DIRECT_DEBIT) {
    return { method: input.method };
  }
  if (input.method !== METHOD_CARD) {
    return undefined;
  }
  const result = tokeniseCard({ pan: input.pan, expiryMonth: input.expiryMonth, expiryYear: input.expiryYear }, now);
  return result.ok ? result.token : undefined;
}

function storeToken(
  profile: CustomerProfile,
  open: DeliveryOrder | undefined,
  token: PaymentToken,
  deps: AddressDeps,
): void {
  deps.profiles.save({ ...profile, token });
  if (open?.status === STATUS_SCHEDULED) {
    deps.deliveries.save({ ...open, token });
  }
  deps.outbox.append(EVENT_PAYMENT_CHANGED);
}

function billingOf(input: BillingInput): Address {
  return { line1: input.line1, line2: input.line2, city: input.city, postcode: input.postcode };
}
