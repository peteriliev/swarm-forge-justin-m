import type { CustomerProfile, DeliveryOrder, Subscription } from "../domain/types";
import { getShop, projectNow, type Shop } from "./composition.server";
import { readCustomerId, redirectSeeOther } from "./http.server";
import { findDelivery, findSubscription } from "./state.server";

const DASHBOARD_PATH = "/dashboard";

export type Subscriber = {
  shop: Shop;
  customerId: string;
  subscription: Subscription;
  profile: CustomerProfile;
  open: DeliveryOrder | undefined;
};

/** The fixture customer with a subscription and a profile. Anyone else goes back to the dashboard. */
export function requireSubscriber(request: Request): Subscriber {
  const shop = getShop();
  projectNow(shop);
  const customerId = readCustomerId(request);
  const subscription = findSubscription(shop.state, customerId);
  const profile = customerId ? shop.profiles.find(customerId) : undefined;
  if (!customerId || !subscription || !profile) {
    throw redirectSeeOther(DASHBOARD_PATH);
  }
  return { shop, customerId, subscription, profile, open: findDelivery(shop.state, subscription.id) };
}
