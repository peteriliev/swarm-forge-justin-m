import { changeSchedule } from "../domain/change-schedule";
import { parseFrequency } from "../domain/frequency";
import { FREQUENCY_BIWEEKLY } from "../domain/market";
import { validateMix } from "../domain/mix";
import { BIWEEKLY_BLOCKED } from "../copy";
import type { ChangeDateView, ChangedView, FrequencyView, ItemsView } from "../view-models";
import { requireActive, standardMix, type ActiveCustomer } from "./active.server";
import { formatIsoDate } from "./format.server";
import { quantitiesFrom } from "./form.server";
import { formText, redirectSeeOther } from "./http.server";
import {
  presentChangeDate,
  presentChanged,
  presentFrequencies,
  presentItems,
} from "./present.server";
import { type ChangeDraft } from "./state.server";

const DASHBOARD_PATH = "/dashboard";
const ITEMS_PATH = "/change/items";
const DATE_PATH = "/change/date";
const CONFIRMATION_PATH = "/change/confirmation";
const INTENT_FIELD = "intent";
const INTENT_UPDATE = "update";

type Changing = ActiveCustomer;

/** Starts a change: seeds the change draft from the standard order and shows the frequencies. */
export function changeFrequencyPage(request: Request): FrequencyView {
  const changing = requireChanging(request);
  return presentFrequencies(seedDraft(changing).frequency);
}

/** Stores the chosen frequency, then goes to items when the quantity is illegal for it. */
export async function saveChangeFrequency(request: Request): Promise<Response> {
  const changing = requireChanging(request);
  const draft = draftFor(changing);
  const form = await request.formData();
  draft.frequency = parseFrequency(formText(form, "frequency")) ?? draft.frequency;
  if (validateMix(draft.types, draft.quantities, draft.frequency)) {
    return redirectSeeOther(ITEMS_PATH);
  }
  return redirectSeeOther(DATE_PATH);
}

/** Shows the items step with the reason when the quantity does not fit the frequency. */
export function changeItemsPage(request: Request): ItemsView {
  const changing = requireChanging(request);
  const draft = draftFor(changing);
  const view = presentItems(draft.types, draft.quantities, changing.shop, draft.frequency);
  return { ...view, notice: itemsNotice(draft) };
}

/** Updates the estimate, or continues to the date step when the mix fits the frequency. */
export async function saveChangeItems(request: Request): Promise<Response | { error: string }> {
  const changing = requireChanging(request);
  const form = await request.formData();
  const draft = draftFor(changing);
  draft.quantities = quantitiesFrom(form, draft.types, changing.shop.stock);
  if (formText(form, INTENT_FIELD) === INTENT_UPDATE) {
    return redirectSeeOther(ITEMS_PATH);
  }
  const error = validateMix(draft.types, draft.quantities, draft.frequency);
  if (error) {
    return { error };
  }
  return redirectSeeOther(DATE_PATH);
}

/** Shows the regular start date, terms, and save button. */
export function changeDatePage(request: Request): ChangeDateView {
  const draft = draftFor(requireChanging(request));
  return presentChangeDate(draft.frequency, draft.start);
}

/** Saves the schedule, or returns the message to show. */
export async function saveChangeDate(request: Request): Promise<Response | { error: string }> {
  const changing = requireChanging(request);
  const form = await request.formData();
  const draft = draftFor(changing);
  draft.start = formText(form, "regularStart");
  const result = changeSchedule(
    changing.subscription,
    changing.open,
    { ...draft, termsVersion: formText(form, "terms") },
    changing.shop.clock.now(),
    changing.shop,
  );
  if (!result.ok) {
    return { error: result.error };
  }
  changing.shop.state.changeResults.set(changing.customerId, result.changes);
  return redirectSeeOther(CONFIRMATION_PATH);
}

/** Shows what changed. Nothing changed sends the customer back to the dashboard. */
export function changedPage(request: Request): ChangedView {
  const changing = requireChanging(request);
  const changes = changing.shop.state.changeResults.get(changing.customerId);
  if (!changes || !(changes.frequency || changes.dates || changes.items)) {
    throw redirectSeeOther(DASHBOARD_PATH);
  }
  return presentChanged(changing.subscription, changes, changing.shop.catalogue.price);
}

function itemsNotice(draft: ChangeDraft): string | undefined {
  const error = validateMix(draft.types, draft.quantities, draft.frequency);
  if (error && draft.frequency === FREQUENCY_BIWEEKLY) {
    return BIWEEKLY_BLOCKED;
  }
  return error;
}

function requireChanging(request: Request): Changing {
  return requireActive(request);
}

function seedDraft(changing: Changing): ChangeDraft {
  const standard = changing.subscription.standardOrder;
  const draft = {
    ...standardMix(changing.subscription),
    frequency: standard.frequency,
    start: formatIsoDate(standard.window.start),
  };
  changing.shop.state.changeDrafts.set(changing.customerId, draft);
  return draft;
}

function draftFor(changing: Changing): ChangeDraft {
  return changing.shop.state.changeDrafts.get(changing.customerId) ?? seedDraft(changing);
}
