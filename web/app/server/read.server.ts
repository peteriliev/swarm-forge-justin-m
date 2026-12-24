import type { ConfirmationView, DashboardView, ObserveView } from "../view-models";
import { londonCivilDate } from "../domain/civil-date";
import { expiryWarning } from "../domain/payment";
import { STATUS_INACTIVE, STATUS_PAUSED } from "../domain/market";
import type { Subscription } from "../domain/types";
import { getShop, projectNow, type Shop } from "./composition.server";
import { readCustomerId, redirectSeeOther, seamsClosed } from "./http.server";
import {
  presentConfirmation,
  presentDashboard,
  presentEmptyDashboard,
  presentIdle,
  presentObserve,
} from "./present.server";
import { findDelivery, findSubscription, findSubscriptionById } from "./state.server";

const DASHBOARD_PATH = "/dashboard";
const IDLE_STATUSES: readonly string[] = [STATUS_PAUSED, STATUS_INACTIVE];

/** Shows the confirmed subscription. */
export function confirmationPage(reference: string): ConfirmationView {
  const shop = getShop();
  projectNow(shop);
  const subscription = findSubscriptionById(shop.state, reference);
  const delivery = subscription ? findDelivery(shop.state, subscription.id) : undefined;
  if (!subscription || !delivery) {
    throw redirectSeeOther(DASHBOARD_PATH);
  }
  return presentConfirmation(subscription, delivery, shop.state.reactivated.has(subscription.id));
}

/** Shows this customer's subscription, or the promo when they have none. */
export function dashboardPage(request: Request): DashboardView {
  const shop = getShop();
  projectNow(shop);
  const subscription = findSubscription(shop.state, readCustomerId(request));
  const delivery = subscription ? findDelivery(shop.state, subscription.id) : undefined;
  if (subscription && !delivery && IDLE_STATUSES.includes(subscription.status)) {
    return presentIdle(subscription);
  }
  if (!subscription || !delivery) {
    return presentEmptyDashboard();
  }
  return presentDashboard(subscription, delivery, cardDue(shop, subscription));
}

function cardDue(shop: Shop, subscription: Subscription): boolean {
  const token = shop.profiles.find(subscription.customerId)?.token;
  if (!token) {
    return false;
  }
  return expiryWarning(token, subscription.status, londonCivilDate(shop.clock.now()));
}

/** Renders the test observe page, or 404 when the seam is off. */
export function observePage(request: Request): ObserveView {
  const closed = seamsClosed();
  if (closed) {
    throw closed;
  }
  const shop = getShop();
  projectNow(shop);
  return presentObserve(shop.state, readCustomerId(request));
}
