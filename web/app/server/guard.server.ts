import { getShop, projectNow } from "./composition.server";
import { readCustomerId, redirectSeeOther } from "./http.server";
import { findSubscription } from "./state.server";

const TYPE_PATH = "/configure/type";

/** Redirects to the notice when this customer already has a subscription. */
export function refuseSecond(request: Request): Response | undefined {
  const shop = getShop();
  projectNow(shop);
  if (findSubscription(shop.state, readCustomerId(request))) {
    return redirectSeeOther(TYPE_PATH);
  }
  return undefined;
}
