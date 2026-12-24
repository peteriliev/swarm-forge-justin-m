import { flavourBySku } from "../domain/flavours";
import { standardQuantities } from "../domain/change-items";
import { STATUS_ACTIVE } from "../domain/market";
import { normalizeTypes, type Quantities } from "../domain/mix";
import type { DeliveryOrder, Subscription } from "../domain/types";
import { getShop, projectNow, type Shop } from "./composition.server";
import { readCustomerId, redirectSeeOther } from "./http.server";
import { findDelivery, findSubscription } from "./state.server";

const DASHBOARD_PATH = "/dashboard";

export type ActiveCustomer = {
  shop: Shop;
  customerId: string;
  subscription: Subscription;
  open: DeliveryOrder | undefined;
};

/** The fixture customer with an Active subscription. Anyone else goes back to the dashboard. */
export function requireActive(request: Request): ActiveCustomer {
  const shop = getShop();
  projectNow(shop);
  const customerId = readCustomerId(request);
  const subscription = findSubscription(shop.state, customerId);
  if (!customerId || !subscription || subscription.status !== STATUS_ACTIVE) {
    throw redirectSeeOther(DASHBOARD_PATH);
  }
  return { shop, customerId, subscription, open: findDelivery(shop.state, subscription.id) };
}

/** The product types and cartons of the standard order, for seeding a draft. */
export function standardMix(subscription: Subscription): { types: string[]; quantities: Quantities } {
  const quantities = standardQuantities(subscription.standardOrder.lines);
  const types = Object.keys(quantities).map((sku) => flavourBySku(sku)?.type ?? "");
  return { types: normalizeTypes(types), quantities };
}
