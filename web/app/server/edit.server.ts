import { changeItems } from "../domain/change-items";
import { normalizeTypes, pruneQuantities, validateTypes } from "../domain/mix";
import type { EditedView, ItemsView, TypeView } from "../view-models";
import { requireEditable, standardMix, type ActiveCustomer } from "./active.server";
import { quantitiesFrom, typesFrom } from "./form.server";
import { formText, redirectSeeOther } from "./http.server";
import { presentEdited, presentItems, presentTypes } from "./present.server";
import { type EditDraft } from "./state.server";

const ITEMS_PATH = "/edit/items";
const CONFIRMATION_PATH = "/edit/confirmation";
const INTENT_FIELD = "intent";
const INTENT_UPDATE = "update";

type Editing = ActiveCustomer;

/** Starts an edit: seeds the edit draft from the standard order and shows the types. */
export function editTypePage(request: Request): TypeView {
  const editing = requireEditing(request);
  return presentTypes(seedDraft(editing).types);
}

/** Stores the selected types on the edit draft, or returns the message to show. */
export async function saveEditTypes(request: Request): Promise<Response | { error: string }> {
  const editing = requireEditing(request);
  const types = normalizeTypes(typesFrom(await request.formData()));
  const error = validateTypes(types);
  if (error) {
    return { error };
  }
  const draft = draftFor(editing);
  draft.types = types;
  draft.quantities = pruneQuantities(types, draft.quantities);
  return redirectSeeOther(ITEMS_PATH);
}

/** Shows the items step prefilled from the edit draft. */
export function editItemsPage(request: Request): ItemsView {
  const editing = requireEditing(request);
  const draft = draftFor(editing);
  const frequency = editing.subscription.standardOrder.frequency;
  return presentItems(draft.types, draft.quantities, editing.shop, frequency);
}

/** Updates the estimate, or saves the changes when the mix is valid. */
export async function saveEditItems(request: Request): Promise<Response | { error: string }> {
  const editing = requireEditing(request);
  const form = await request.formData();
  const draft = draftFor(editing);
  draft.quantities = quantitiesFrom(form, draft.types, editing.shop.stock);
  if (formText(form, INTENT_FIELD) === INTENT_UPDATE) {
    return redirectSeeOther(ITEMS_PATH);
  }
  const result = changeItems(editing.subscription, editing.open, draft.types, draft.quantities, editing.shop);
  if (!result.ok) {
    return { error: result.error };
  }
  return redirectSeeOther(CONFIRMATION_PATH);
}

/** Shows the stored standard order after a change. */
export function editedPage(request: Request): EditedView {
  const editing = requireEditing(request);
  return presentEdited(editing.subscription, editing.shop.catalogue.price);
}

function requireEditing(request: Request): Editing {
  return requireEditable(request);
}

function seedDraft(editing: Editing): EditDraft {
  const draft = standardMix(editing.subscription);
  editing.shop.state.editDrafts.set(editing.customerId, draft);
  return draft;
}

function draftFor(editing: Editing): EditDraft {
  return editing.shop.state.editDrafts.get(editing.customerId) ?? seedDraft(editing);
}
