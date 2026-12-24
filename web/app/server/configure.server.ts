import { deliveryWindow } from "../domain/offer";
import { flavoursOfTypes } from "../domain/flavours";
import { FREQUENCY_MONTHLY } from "../domain/market";
import { normalizeTypes, parseQuantity, pruneQuantities, validateMix, validateTypes, type Quantities } from "../domain/mix";
import type { StockPort } from "../domain/ports";
import type { DateView, ItemsView, TypeView } from "../view-models";
import { getShop, projectNow } from "./composition.server";
import { refuseSecond } from "./guard.server";
import { formText, readCustomerId, redirectSeeOther, requireCustomer } from "./http.server";
import { presentBlockedConfigurator, presentDate, presentItems, presentTypes } from "./present.server";
import { draftQuantities, draftTypes, ensureDraft, findSubscription } from "./state.server";

const TYPE_FIELD = "type";
const INTENT_FIELD = "intent";
const INTENT_UPDATE = "update";
const FREQUENCY_PATH = "/configure/frequency";
const ITEMS_PATH = "/configure/items";
const DATE_PATH = "/configure/date";
const DETAILS_PATH = "/checkout/details";

/** Projects the shop before a read-only configurator page. */
export function prepare(): Record<string, never> {
  projectNow(getShop());
  return {};
}

/** Projects a later step, or redirects when a subscription already exists. */
export function prepareStep(request: Request): Response | Record<string, never> {
  const refused = refuseSecond(request);
  if (refused) {
    return refused;
  }
  return prepare();
}

/** Shows the type step, or the notice that one subscription already exists. */
export function typePage(request: Request): TypeView {
  const shop = getShop();
  projectNow(shop);
  if (findSubscription(shop.state, readCustomerId(request))) {
    return presentBlockedConfigurator();
  }
  return presentTypes(draftTypes(draftOf(request)));
}

/** Stores the selected product types, or returns the message to show. */
export async function saveTypes(request: Request): Promise<Response | { error: string }> {
  const refused = refuseSecond(request);
  if (refused) {
    return refused;
  }
  return writeTypes(request);
}

/** Stores the monthly cadence and moves to items. */
export function saveFrequency(request: Request): Response {
  const refused = refuseSecond(request);
  if (refused) {
    return refused;
  }
  return writeFrequency(request);
}

/** Shows the items step with the running count and estimate. */
export function itemsPage(request: Request): ItemsView {
  const shop = getShop();
  projectNow(shop);
  const draft = draftOf(request);
  return presentItems(draftTypes(draft), draftQuantities(draft), shop.stock);
}

/** Stores the cartons, then updates the estimate or continues when the mix is valid. */
export async function saveItems(request: Request): Promise<Response | { error: string }> {
  const refused = refuseSecond(request);
  if (refused) {
    return refused;
  }
  return writeItems(request);
}

/** Opens the date step, or redirects when a subscription already exists. */
export function openDate(request: Request): DateView | Response {
  const refused = refuseSecond(request);
  if (refused) {
    return refused;
  }
  return datePage();
}

/** Stores the offered window and moves to delivery details. */
export function saveDate(request: Request): Response {
  const refused = refuseSecond(request);
  if (refused) {
    return refused;
  }
  return storeDate(request);
}

async function writeTypes(request: Request): Promise<Response | { error: string }> {
  const shop = getShop();
  projectNow(shop);
  const types = normalizeTypes(typesFrom(await request.formData()));
  const error = validateTypes(types);
  if (error) {
    return { error };
  }
  const draft = ensureDraft(shop.state, requireCustomer(request));
  draft.types = types;
  draft.quantities = pruneQuantities(types, draftQuantities(draft));
  return redirectSeeOther(FREQUENCY_PATH);
}

function writeFrequency(request: Request): Response {
  const draft = draftFor(request);
  draft.frequency = FREQUENCY_MONTHLY;
  return redirectSeeOther(ITEMS_PATH);
}

async function writeItems(request: Request): Promise<Response | { error: string }> {
  const shop = getShop();
  projectNow(shop);
  const form = await request.formData();
  const draft = ensureDraft(shop.state, requireCustomer(request));
  const types = draftTypes(draft);
  draft.types = types;
  draft.quantities = quantitiesFrom(form, types, shop.stock);
  if (formText(form, INTENT_FIELD) === INTENT_UPDATE) {
    return redirectSeeOther(ITEMS_PATH);
  }
  const error = validateMix(types, draft.quantities);
  if (error) {
    return { error };
  }
  return redirectSeeOther(DATE_PATH);
}

function typesFrom(form: FormData): string[] {
  return form.getAll(TYPE_FIELD).filter((value): value is string => typeof value === "string");
}

function quantitiesFrom(form: FormData, types: string[], stock: StockPort): Quantities {
  const quantities: Quantities = {};
  for (const flavour of flavoursOfTypes(types)) {
    quantities[flavour.sku] = postedQuantity(form, flavour.sku, stock);
  }
  return quantities;
}

function postedQuantity(form: FormData, sku: string, stock: StockPort): number {
  if (stock.available(sku) <= 0) {
    return 0;
  }
  return parseQuantity(formText(form, sku));
}

function draftOf(request: Request) {
  const customerId = readCustomerId(request);
  if (!customerId) {
    return undefined;
  }
  return getShop().state.drafts.get(customerId);
}

function datePage(): DateView {
  const shop = getShop();
  projectNow(shop);
  return presentDate(deliveryWindow(shop.clock.now()));
}

function storeDate(request: Request): Response {
  const shop = getShop();
  projectNow(shop);
  const draft = ensureDraft(shop.state, requireCustomer(request));
  draft.window = deliveryWindow(shop.clock.now());
  return redirectSeeOther(DETAILS_PATH);
}

function draftFor(request: Request) {
  const shop = getShop();
  projectNow(shop);
  return ensureDraft(shop.state, requireCustomer(request));
}
