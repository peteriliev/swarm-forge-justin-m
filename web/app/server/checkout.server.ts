import { placeOrder } from "../domain/place-order";
import type { Address, DeliveryWindow, Frequency, PaymentToken } from "../domain/types";
import { validateDetails } from "../domain/details";
import { mixEstimate, mixLines, type Quantities } from "../domain/mix";
import { tokeniseCard } from "../domain/card";
import { ERROR_CARD, MARKETING_YES } from "../domain/market";
import type { DetailsErrors } from "../domain/types";
import type { ReviewView } from "../view-models";
import { getShop, placeOrderDeps, projectNow } from "./composition.server";
import { refuseSecond } from "./guard.server";
import { formText, redirectSeeOther, requireCustomer } from "./http.server";
import { logConfirmed } from "./log.server";
import { presentReview } from "./present.server";
import type { Draft } from "./state.server";
import { draftFrequency, draftQuantities, ensureDraft } from "./state.server";

const DATE_PATH = "/configure/date";
const DETAILS_PATH = "/checkout/details";
const PAYMENT_PATH = "/checkout/payment";
const REVIEW_PATH = "/checkout/review";
const TERMS_FIELD = "terms";
const MARKETING_FIELD = "marketing";

export type DetailsResult = Response | { errors: DetailsErrors };
export type PaymentResult = Response | { error: string };

/** Stores a valid delivery address on the draft, or returns the field errors. */
export async function saveDetails(request: Request): Promise<DetailsResult> {
  const refused = refuseSecond(request);
  if (refused) {
    return refused;
  }
  const shop = getShop();
  projectNow(shop);
  const input = detailsFrom(await request.formData());
  const errors = validateDetails(input);
  if (errors) {
    return { errors };
  }
  const draft = ensureDraft(shop.state, requireCustomer(request));
  draft.fullName = input.fullName;
  draft.phone = input.phone;
  draft.address = addressFrom(input);
  return redirectSeeOther(PAYMENT_PATH);
}

/** Tokenises the card onto the draft, or stays on payment without the PAN. */
export async function savePayment(request: Request): Promise<PaymentResult> {
  const refused = refuseSecond(request);
  if (refused) {
    return refused;
  }
  const shop = getShop();
  projectNow(shop);
  const form = await request.formData();
  const result = tokeniseCard(cardFrom(form), shop.clock.now());
  if (!result.ok) {
    return { error: ERROR_CARD };
  }
  ensureDraft(shop.state, requireCustomer(request)).token = result.token;
  return redirectSeeOther(REVIEW_PATH);
}

/** Shows the review, or redirects when a subscription already exists. */
export function openReview(request: Request): ReviewView | Response {
  const refused = refuseSecond(request);
  if (refused) {
    return refused;
  }
  return reviewPage(request);
}

/** Shows the estimate, the token brand, and the last 4. */
export function reviewPage(request: Request): ReviewView {
  const shop = getShop();
  projectNow(shop);
  const draft = requireComplete(shop.state.drafts.get(requireCustomer(request)));
  return presentReview({
    fullName: draft.fullName,
    token: draft.token,
    window: draft.window,
    lines: mixLines(draft.quantities, shop.catalogue.price),
    estimate: mixEstimate(draft.quantities, shop.catalogue.price),
    frequency: draft.frequency,
  });
}

/** Places the order when the terms are present. Capture is not called. */
export async function submitOrder(request: Request): Promise<PaymentResult> {
  const refused = refuseSecond(request);
  if (refused) {
    return refused;
  }
  const shop = getShop();
  projectNow(shop);
  const customerId = requireCustomer(request);
  const draft = requireComplete(shop.state.drafts.get(customerId));
  const form = await request.formData();
  const result = placeOrder(commandFrom(draft, form), placeOrderDeps(shop));
  if (!result.ok) {
    return { error: result.error };
  }
  logConfirmed(result.subscription);
  shop.state.drafts.delete(customerId);
  return redirectSeeOther(`/confirmation/${result.subscription.id}`);
}

function detailsFrom(form: FormData) {
  return {
    fullName: formText(form, "fullName"),
    phone: formText(form, "phone"),
    addressLine1: formText(form, "addressLine1"),
    addressLine2: formText(form, "addressLine2"),
    city: formText(form, "city"),
    postcode: formText(form, "postcode"),
  };
}

function addressFrom(input: ReturnType<typeof detailsFrom>): Address {
  return {
    line1: input.addressLine1,
    line2: input.addressLine2,
    city: input.city,
    postcode: input.postcode,
  };
}

function cardFrom(form: FormData) {
  return {
    pan: formText(form, "cardNumber"),
    expiryMonth: formText(form, "expiryMonth"),
    expiryYear: formText(form, "expiryYear"),
  };
}

type CompleteDraft = {
  customerId: string;
  fullName: string;
  phone: string;
  address: Address;
  token: PaymentToken;
  window: DeliveryWindow;
  quantities: Quantities;
  frequency: Frequency;
};

function requireComplete(draft: Draft | undefined): CompleteDraft {
  const complete = draft ? completeDraft(draft) : undefined;
  if (!complete) {
    throw redirectSeeOther(missingStep(draft));
  }
  return complete;
}

function missingStep(draft: Draft | undefined): string {
  if (!draft?.window) {
    return DATE_PATH;
  }
  if (!draft.fullName || !draft.phone || !draft.address) {
    return DETAILS_PATH;
  }
  return PAYMENT_PATH;
}

function completeDraft(draft: Draft): CompleteDraft | undefined {
  if (!draft.fullName || !draft.phone || !draft.address || !draft.token || !draft.window) {
    return undefined;
  }
  return {
    customerId: draft.customerId,
    fullName: draft.fullName,
    phone: draft.phone,
    address: draft.address,
    token: draft.token,
    window: draft.window,
    quantities: draftQuantities(draft),
    frequency: draftFrequency(draft),
  };
}

function commandFrom(draft: CompleteDraft, form: FormData) {
  return {
    customerId: draft.customerId,
    fullName: draft.fullName,
    phone: draft.phone,
    address: draft.address,
    token: draft.token,
    window: draft.window,
    quantities: draft.quantities,
    frequency: draft.frequency,
    termsVersion: formText(form, TERMS_FIELD),
    marketingOptIn: formText(form, MARKETING_FIELD) === MARKETING_YES,
  };
}
