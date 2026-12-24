import {
  changeBillingAddress,
  changePaymentMethod,
  removePaymentMethod,
} from "../domain/payment";
import type { DetailsFormView, DetailsValues, PaymentFormView } from "../view-models";
import { textFields } from "./form.server";
import { formText, redirectSeeOther } from "./http.server";
import {
  presentBillingValues,
  presentPaymentForm,
} from "./present-details.server";
import { requireSubscriber, type Subscriber } from "./subscriber.server";

const CONFIRMATION_PATH = "/details/confirmation";
const INTENT_FIELD = "intent";
const INTENT_REMOVE = "remove";
const BILLING_FIELDS = ["line1", "line2", "city", "postcode", "country"] as const;

export type PaymentPosted = { error?: string };
export type BillingPosted = { values: DetailsValues; error?: string };

/** Shows the payment method choices with the stored one checked. */
export function paymentPage(request: Request): PaymentFormView {
  return presentPaymentForm(requireSubscriber(request).profile.token);
}

/** Saves or removes the payment method, or returns the message to show. */
export async function savePayment(request: Request): Promise<Response | PaymentPosted> {
  const subscriber = requireSubscriber(request);
  const form = await request.formData();
  const result = applyPayment(subscriber, form);
  if (!result.ok) {
    return { error: result.error };
  }
  return confirmed(subscriber);
}

/** Shows the billing form prefilled from the profile. */
export function billingPage(request: Request): DetailsFormView {
  return { values: presentBillingValues(requireSubscriber(request).profile) };
}

/** Saves the billing address, or returns the form with the message to show. */
export async function saveBilling(request: Request): Promise<Response | BillingPosted> {
  const subscriber = requireSubscriber(request);
  const form = await request.formData();
  const values = { ...textFields(form, BILLING_FIELDS), phone: "" };
  const result = changeBillingAddress(subscriber.profile, subscriber.open, values, subscriber.shop);
  if (!result.ok) {
    return { values, error: result.error };
  }
  return confirmed(subscriber);
}

function applyPayment(subscriber: Subscriber, form: FormData) {
  const { profile, open, shop, subscription } = subscriber;
  if (formText(form, INTENT_FIELD) === INTENT_REMOVE) {
    return removePaymentMethod(profile, open, subscription.status, shop);
  }
  const input = {
    method: formText(form, "method"),
    pan: formText(form, "cardNumber"),
    expiryMonth: formText(form, "expiryMonth"),
    expiryYear: formText(form, "expiryYear"),
  };
  return changePaymentMethod(profile, open, input, shop, shop.clock.now());
}

function confirmed(subscriber: Subscriber): Response {
  subscriber.shop.state.detailsChanges.set(subscriber.customerId, "payment");
  return redirectSeeOther(CONFIRMATION_PATH);
}
