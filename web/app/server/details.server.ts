import { changeAddress, lookupAddress, type AddressInput } from "../domain/change-address";
import type { DetailsDoneView, DetailsFormView, DetailsValues, DetailsView } from "../view-models";
import { STATUS_ACTIVE } from "../domain/market";
import type { Shop } from "./composition.server";
import { textFields } from "./form.server";
import { formText, redirectSeeOther } from "./http.server";
import {
  presentDetails,
  presentDetailsDone,
  presentDetailsValues,
} from "./present-details.server";
import { requireSubscriber } from "./subscriber.server";

const CONFIRMATION_PATH = "/details/confirmation";
const INTENT_FIELD = "intent";
const INTENT_LOOKUP = "lookup";

export type DetailsPosted = { values: DetailsValues; error?: string };

/** Shows the stored ship-to and phone. */
export function detailsPage(request: Request): DetailsView {
  const subscriber = requireSubscriber(request);
  return presentDetails(subscriber.profile, subscriber.subscription.status === STATUS_ACTIVE);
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
  subscriber.shop.state.detailsChanges.set(subscriber.customerId, "address");
  return redirectSeeOther(CONFIRMATION_PATH);
}

/** Shows the stored details after a change. */
export function detailsDonePage(request: Request): DetailsDoneView {
  const subscriber = requireSubscriber(request);
  const change = subscriber.shop.state.detailsChanges.get(subscriber.customerId) ?? "address";
  return presentDetailsDone(subscriber.profile, change);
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
