import { gapBase } from "../domain/gap";
import { applySkip, skipOptions } from "../domain/skip";
import type { DeliveryOrder, Subscription } from "../domain/types";
import type { RescheduledView, SkipView } from "../view-models";
import { deliveryDeps, getShop, projectNow } from "./composition.server";
import { formText, readCustomerId, redirectSeeOther } from "./http.server";
import { presentSkip, presentSkipped } from "./present.server";
import { findDelivery, findSubscription, listOrders } from "./state.server";

const DASHBOARD_PATH = "/dashboard";
const CONFIRMATION_PATH = "/skip/confirmation";
const LENGTH_FIELD = "length";

type Open = { subscription: Subscription; order: DeliveryOrder };

/** Shows the skip choices, the limit notes, or the lock message. */
export function skipPage(request: Request): SkipView {
  const { subscription, order } = requireOpen(request);
  const base = gapBase(listOrders(getShop().state, subscription.id), order);
  return presentSkip(order, skipOptions(order, subscription.standardOrder.frequency, base));
}

/** Skips the open order, or returns the message to show. */
export async function saveSkip(request: Request): Promise<Response | { error: string }> {
  const { subscription, order } = requireOpen(request);
  const shop = getShop();
  const orders = listOrders(shop.state, subscription.id);
  const length = formText(await request.formData(), LENGTH_FIELD);
  const result = applySkip(order, subscription, orders, length, deliveryDeps(shop));
  if (!result.ok) {
    return { error: result.error };
  }
  return redirectSeeOther(CONFIRMATION_PATH);
}

/** Shows the new window and cut-off after a skip. */
export function skippedPage(request: Request): RescheduledView {
  return presentSkipped(requireOpen(request).order);
}

function requireOpen(request: Request): Open {
  const shop = getShop();
  projectNow(shop);
  const subscription = findSubscription(shop.state, readCustomerId(request));
  const order = subscription ? findDelivery(shop.state, subscription.id) : undefined;
  if (!subscription || !order) {
    throw redirectSeeOther(DASHBOARD_PATH);
  }
  return { subscription, order };
}
