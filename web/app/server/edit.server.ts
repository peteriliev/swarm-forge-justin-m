import { changeItems, standardQuantities } from "../domain/change-items";
import { flavourBySku } from "../domain/flavours";
import { STATUS_ACTIVE } from "../domain/market";
import { normalizeTypes, pruneQuantities, validateTypes } from "../domain/mix";
import type { DeliveryOrder, Subscription } from "../domain/types";
import type { EditedView, ItemsView, TypeView } from "../view-models";
import { getShop, projectNow, type Shop } from "./composition.server";
import { quantitiesFrom, typesFrom } from "./form.server";
import { formText, readCustomerId, redirectSeeOther } from "./http.server";
import { presentEdited, presentItems, presentTypes } from "./present.server";
import { findDelivery, findSubscription, type EditDraft } from "./state.server";

const DASHBOARD_PATH = "/dashboard";
const ITEMS_PATH = "/edit/items";
const CONFIRMATION_PATH = "/edit/confirmation";
const INTENT_FIELD = "intent";
const INTENT_UPDATE = "update";

type Editing = {
  shop: Shop;
  customerId: string;
  subscription: Subscription;
  open: DeliveryOrder | undefined;
};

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
  const shop = getShop();
  projectNow(shop);
  const customerId = readCustomerId(request);
  const subscription = findSubscription(shop.state, customerId);
  if (!customerId || !subscription || subscription.status !== STATUS_ACTIVE) {
    throw redirectSeeOther(DASHBOARD_PATH);
  }
  return { shop, customerId, subscription, open: findDelivery(shop.state, subscription.id) };
}

function seedDraft(editing: Editing): EditDraft {
  const quantities = standardQuantities(editing.subscription.standardOrder.lines);
  const types = Object.keys(quantities).map((sku) => flavourBySku(sku)?.type ?? "");
  const draft = { types: normalizeTypes(types), quantities };
  editing.shop.state.editDrafts.set(editing.customerId, draft);
  return draft;
}

function draftFor(editing: Editing): EditDraft {
  return editing.shop.state.editDrafts.get(editing.customerId) ?? seedDraft(editing);
}
