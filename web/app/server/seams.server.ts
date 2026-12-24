import { applyDeliveryEvent, parseDeliveryEvent } from "../domain/delivery";
import { parseQuantity } from "../domain/mix";
import { subscriptionStatus } from "../domain/subscription";
import { deliveryDeps, getShop, projectNow } from "./composition.server";
import {
  badRequest,
  conflict,
  customerCookie,
  formText,
  noContent,
  parseInstant,
  readCustomerId,
  redirectSeeOther,
  safeNext,
  seamsClosed,
} from "./http.server";
import { findDelivery, findSubscription, resetState, setCaptureMode, setPrice, setStock } from "./state.server";

const STATUS_FIELD = "status";
const WHOLE = /^\d+$/;

/** Clears the simulator and sets the clock back to 1 Dec 2020. */
export function resetSimulator(): Response {
  const closed = seamsClosed();
  if (closed) {
    return closed;
  }
  const shop = getShop();
  projectNow(shop);
  resetState(shop.state);
  return noContent();
}

/** Sets the customer_id cookie and redirects to next. */
export async function setFixture(request: Request): Promise<Response> {
  const closed = seamsClosed();
  if (closed) {
    return closed;
  }
  projectNow(getShop());
  const form = await request.formData();
  const customerId = formText(form, "customerId");
  return redirectSeeOther(safeNext(formText(form, "next")), customerCookie(customerId));
}

/** Moves the process clock to an ISO-8601 instant. */
export async function setClock(request: Request): Promise<Response> {
  const closed = seamsClosed();
  if (closed) {
    return closed;
  }
  const shop = getShop();
  projectNow(shop);
  const instant = parseInstant(formText(await request.formData(), "instant"));
  if (!instant) {
    return badRequest();
  }
  shop.clock.set(instant);
  return noContent();
}

/** Sets the current customer's stored status. It does not create a row. */
export async function setStatus(request: Request): Promise<Response> {
  const closed = seamsClosed();
  if (closed) {
    return closed;
  }
  const shop = getShop();
  projectNow(shop);
  const status = subscriptionStatus(formText(await request.formData(), STATUS_FIELD));
  const subscription = findSubscription(shop.state, readCustomerId(request));
  if (!status || !subscription) {
    return badRequest();
  }
  subscription.status = status;
  return noContent();
}

/** Sets the on-hand stock of one flavour sku. */
export async function setStockSeam(request: Request): Promise<Response> {
  const closed = seamsClosed();
  if (closed) {
    return closed;
  }
  const shop = getShop();
  projectNow(shop);
  const form = await request.formData();
  const onHand = formText(form, "onHand");
  if (!/^\d+$/.test(onHand) || !setStock(shop.state, formText(form, "sku"), parseQuantity(onHand))) {
    return badRequest();
  }
  projectNow(shop);
  return noContent();
}

/** Primes the payment port to approve or decline. */
export async function setCaptureSeam(request: Request): Promise<Response> {
  const closed = seamsClosed();
  if (closed) {
    return closed;
  }
  const shop = getShop();
  projectNow(shop);
  const mode = formText(await request.formData(), "mode");
  if (!setCaptureMode(shop.state, mode)) {
    return badRequest();
  }
  return noContent();
}

/** Sets the RSP and commitment of one flavour sku. */
export async function setCatalogueSeam(request: Request): Promise<Response> {
  const closed = seamsClosed();
  if (closed) {
    return closed;
  }
  const shop = getShop();
  projectNow(shop);
  const form = await request.formData();
  const price = priceFrom(form);
  if (!price || !setPrice(shop.state, formText(form, "sku"), price)) {
    return badRequest();
  }
  return noContent();
}

function priceFrom(form: FormData) {
  const rsp = formText(form, "rspPence");
  const commitment = formText(form, "commitmentPence");
  if (!WHOLE.test(rsp) || !WHOLE.test(commitment)) {
    return undefined;
  }
  return { rspPence: Number(rsp), commitmentPence: Number(commitment) };
}

/** Applies a dispatch or delivered event to the fixture customer's open order. */
export async function deliveryEventSeam(request: Request): Promise<Response> {
  const closed = seamsClosed();
  if (closed) {
    return closed;
  }
  const shop = getShop();
  projectNow(shop);
  const event = parseDeliveryEvent(formText(await request.formData(), "event"));
  const subscription = findSubscription(shop.state, readCustomerId(request));
  const order = subscription ? findDelivery(shop.state, subscription.id) : undefined;
  if (!event || !subscription || !order) {
    return conflict();
  }
  if (!applyDeliveryEvent(event, order, subscription, deliveryDeps(shop))) {
    return conflict();
  }
  return noContent();
}
