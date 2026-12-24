import { reactivatable } from "../domain/reactivate";
import { getShop, projectNow, type Shop } from "./composition.server";
import { readCustomerId, redirectSeeOther } from "./http.server";
import { findSubscription } from "./state.server";

const TYPE_PATH = "/configure/type";

/** True when this customer has a subscription that can be reactivated and a reactivating draft. */
export function reactivating(shop: Shop, customerId: string | undefined): boolean {
  const subscription = findSubscription(shop.state, customerId);
  const draft = customerId ? shop.state.drafts.get(customerId) : undefined;
  return subscription !== undefined && reactivatable(subscription) && draft?.reactivating === true;
}

/** Redirects to the notice when this customer already has a subscription, unless they are reactivating. */
export function refuseSecond(request: Request): Response | undefined {
  const shop = getShop();
  projectNow(shop);
  const customerId = readCustomerId(request);
  if (findSubscription(shop.state, customerId) && !reactivating(shop, customerId)) {
    return redirectSeeOther(TYPE_PATH);
  }
  return undefined;
}
