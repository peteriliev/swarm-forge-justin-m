import { flavourBySku } from "../domain/flavours";
import { standardQuantities } from "../domain/change-items";
import { changeable } from "../domain/cancel";
import { editable } from "../domain/stock-hold";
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
  return requireCustomerFor(request, (subscription) => changeable(subscription));
}

/** Like requireActive, and also lets in an OnHold subscription whose open order is held for stock. */
export function requireEditable(request: Request): ActiveCustomer {
  return requireCustomerFor(request, editable);
}

function requireCustomerFor(
  request: Request,
  allowed: (subscription: Subscription, open: DeliveryOrder | undefined) => boolean,
): ActiveCustomer {
  const shop = getShop();
  projectNow(shop);
  const customerId = readCustomerId(request);
  const subscription = findSubscription(shop.state, customerId);
  const open = subscription ? findDelivery(shop.state, subscription.id) : undefined;
  if (!customerId || !subscription || !allowed(subscription, open)) {
    throw redirectSeeOther(DASHBOARD_PATH);
  }
  return { shop, customerId, subscription, open };
}

/** The product types and cartons of the standard order, for seeding a draft. */
export function standardMix(subscription: Subscription): { types: string[]; quantities: Quantities } {
  const quantities = standardQuantities(subscription.standardOrder.lines);
  const types = Object.keys(quantities).map((sku) => flavourBySku(sku)?.type ?? "");
  return { types: normalizeTypes(types), quantities };
}
