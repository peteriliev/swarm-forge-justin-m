import { changeAddress, lookupAddress, type AddressInput } from "../domain/change-address";
import type { CustomerProfile, DeliveryOrder } from "../domain/types";
import type { DetailsDoneView, DetailsFormView, DetailsValues, DetailsView } from "../view-models";
import { getShop, projectNow, type Shop } from "./composition.server";
import { textFields } from "./form.server";
import { formText, readCustomerId, redirectSeeOther } from "./http.server";
import {
  presentDetails,
  presentDetailsDone,
  presentDetailsValues,
} from "./present-details.server";
import { findDelivery, findSubscription } from "./state.server";

const DASHBOARD_PATH = "/dashboard";
const CONFIRMATION_PATH = "/details/confirmation";
const INTENT_FIELD = "intent";
const INTENT_LOOKUP = "lookup";

type Subscriber = { shop: Shop; profile: CustomerProfile; open: DeliveryOrder | undefined };

export type DetailsPosted = { values: DetailsValues; error?: string };

/** Shows the stored ship-to and phone. */
export function detailsPage(request: Request): DetailsView {
  return presentDetails(requireSubscriber(request).profile);
}

/** Shows the change form prefilled from the profile. */
export function changeDetailsPage(request: Request): DetailsFormView {
  return { values: presentDetailsValues(requireSubscriber(request).profile) };
}

/** Looks up the postcode or saves the details. Returns the form again unless the save worked. */
export async function saveDetails(request: Request): Promise<Response | DetailsPosted> {
  const subscriber = requireSubscriber(request);
  const form = await request.formData();
  const values = valuesFrom(form);
  if (formText(form, INTENT_FIELD) === INTENT_LOOKUP) {
    return lookUp(subscriber.shop, values);
  }
  const result = changeAddress(subscriber.profile, subscriber.open, toInput(values), subscriber.shop);
  if (!result.ok) {
    return { values, error: result.error };
  }
  return redirectSeeOther(CONFIRMATION_PATH);
}

/** Shows the stored details after a change. */
export function detailsDonePage(request: Request): DetailsDoneView {
  return presentDetailsDone(requireSubscriber(request).profile);
}

function lookUp(shop: Shop, values: DetailsValues): DetailsPosted {
  const found = lookupAddress(shop.postcodes, values.postcode);
  if (!found.ok) {
    return { values, error: found.error };
  }
  return { values: { ...values, ...found.address } };
}

const VALUE_FIELDS = ["line1", "line2", "city", "postcode", "country", "phone"] as const;

function valuesFrom(form: FormData): DetailsValues {
  return textFields(form, VALUE_FIELDS);
}

function toInput(values: DetailsValues): AddressInput {
  return { ...values };
}

function requireSubscriber(request: Request): Subscriber {
  const shop = getShop();
  projectNow(shop);
  const customerId = readCustomerId(request);
  const subscription = findSubscription(shop.state, customerId);
  const profile = customerId ? shop.profiles.find(customerId) : undefined;
  if (!subscription || !profile) {
    throw redirectSeeOther(DASHBOARD_PATH);
  }
  return { shop, profile, open: findDelivery(shop.state, subscription.id) };
}
