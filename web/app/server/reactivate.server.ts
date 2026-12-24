import { reactivatable } from "../domain/reactivate";
import { redirectSeeOther } from "./http.server";
import { standardMix } from "./active.server";
import { requireSubscriber } from "./subscriber.server";

const DASHBOARD_PATH = "/dashboard";
const TYPE_PATH = "/configure/type";

/** Seeds a reactivating draft from the standard order and starts the configurator. */
export function startReactivation(request: Request): Response {
  const { shop, customerId, subscription } = requireSubscriber(request);
  if (!reactivatable(subscription)) {
    return redirectSeeOther(DASHBOARD_PATH);
  }
  const { types, quantities } = standardMix(subscription);
  shop.state.drafts.set(customerId, {
    customerId,
    types,
    quantities,
    frequency: subscription.standardOrder.frequency,
    reactivating: true,
  });
  return redirectSeeOther(TYPE_PATH);
}
