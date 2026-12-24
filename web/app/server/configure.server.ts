import { AMBER_LABEL, HEETS_LABEL } from "../copy";
import { deliveryWindow } from "../domain/offer";
import { FREQUENCY_MONTHLY, PRODUCT_HEETS } from "../domain/market";
import type { DateView, TypeView } from "../view-models";
import { getShop, projectNow } from "./composition.server";
import { refuseSecond } from "./guard.server";
import { readCustomerId, redirectSeeOther, requireCustomer } from "./http.server";
import { presentBlockedConfigurator, presentDate } from "./present.server";
import { ensureDraft, findSubscription } from "./state.server";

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
  return { blocked: false };
}

/** Stores HEETS on the draft and moves to frequency. */
export function saveProduct(request: Request): Response {
  const refused = refuseSecond(request);
  if (refused) {
    return refused;
  }
  return writeProduct(request);
}

/** Stores the monthly cadence and moves to items. */
export function saveFrequency(request: Request): Response {
  const refused = refuseSecond(request);
  if (refused) {
    return refused;
  }
  return writeFrequency(request);
}

/** Stores Amber on the draft and moves to the start date. */
export function saveItems(request: Request): Response {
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

function writeProduct(request: Request): Response {
  const draft = draftFor(request);
  draft.product = PRODUCT_HEETS;
  return redirectSeeOther(FREQUENCY_PATH);
}

function writeFrequency(request: Request): Response {
  const draft = draftFor(request);
  draft.frequency = FREQUENCY_MONTHLY;
  return redirectSeeOther(ITEMS_PATH);
}

function writeItems(request: Request): Response {
  const draft = draftFor(request);
  draft.flavour = AMBER_LABEL;
  return redirectSeeOther(DATE_PATH);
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
  const draft = ensureDraft(shop.state, requireCustomer(request));
  draft.product = draft.product ?? HEETS_LABEL;
  return draft;
}
