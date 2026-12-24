import {
  DASHBOARD_LINK,
  DETAILS_CHANGED_SENTENCE,
  PAYMENT_CHANGED_SENTENCE,
} from "../copy";
import { cancellable, changeable } from "../domain/cancel";
import { describeToken } from "../domain/payment";
import { COUNTRY_UK, METHOD_CARD, METHOD_DIRECT_DEBIT, METHOD_PAYPAL } from "../domain/market";
import type { Address, CustomerProfile, PaymentToken, Subscription } from "../domain/types";
import type {
  DetailsDoneView,
  DetailsValues,
  DetailsView,
  MethodOption,
  PaymentFormView,
} from "../view-models";
import type { DetailsChange } from "./state.server";

const DASHBOARD_HREF = "/dashboard";
const CHANGE_HREF = "/details/change";
const PAYMENT_HREF = "/details/payment";
const BILLING_HREF = "/details/billing";
const PAUSE_HREF = "/pause";
const CANCEL_HREF = "/cancel";
const METHODS = [METHOD_CARD, METHOD_PAYPAL, METHOD_DIRECT_DEBIT] as const;

function addressLines(address: Address): string[] {
  return [address.line1, address.line2, address.city, address.postcode].filter((part) => part !== "");
}

/** Formats the My Details page. */
export function presentDetails(profile: CustomerProfile, subscription: Subscription): DetailsView {
  return {
    addressLines: addressLines(profile.shipTo),
    country: COUNTRY_UK,
    phone: profile.phone,
    changeHref: CHANGE_HREF,
    paymentLine: describeToken(profile.token),
    billingLines: addressLines(profile.billingAddress),
    paymentHref: PAYMENT_HREF,
    billingHref: BILLING_HREF,
    pauseHref: changeable(subscription) ? PAUSE_HREF : undefined,
    cancelHref: cancellable(subscription) ? CANCEL_HREF : undefined,
  };
}

/** The stored profile as form values. */
export function presentDetailsValues(profile: CustomerProfile): DetailsValues {
  return { ...profile.shipTo, country: COUNTRY_UK, phone: profile.phone };
}

/** The stored billing address as form values. The phone is not part of that form. */
export function presentBillingValues(profile: CustomerProfile): DetailsValues {
  return { ...profile.billingAddress, country: COUNTRY_UK, phone: "" };
}

/** The payment method choices, with the stored one checked. */
export function presentPaymentForm(token: PaymentToken): PaymentFormView {
  return { options: METHODS.map((label) => methodOption(label, token)) };
}

function methodOption(label: string, token: PaymentToken): MethodOption {
  return { label, checked: methodOf(token) === label };
}

function methodOf(token: PaymentToken): string {
  if ("brand" in token) {
    return METHOD_CARD;
  }
  return token.method;
}

/** Formats the confirmation from the stored profile. */
export function presentDetailsDone(profile: CustomerProfile, change: DetailsChange): DetailsDoneView {
  return {
    sentence: sentenceFor(change),
    lines: linesFor(profile, change),
    dashboardLabel: DASHBOARD_LINK,
    dashboardHref: DASHBOARD_HREF,
  };
}

function sentenceFor(change: DetailsChange): string {
  if (change === "payment") {
    return PAYMENT_CHANGED_SENTENCE;
  }
  return DETAILS_CHANGED_SENTENCE;
}

function linesFor(profile: CustomerProfile, change: DetailsChange): string[] {
  if (change === "payment") {
    return [describeToken(profile.token), ...addressLines(profile.billingAddress)];
  }
  return [...addressLines(profile.shipTo), profile.phone];
}
