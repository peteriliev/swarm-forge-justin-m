import { cancellable } from "../domain/cancel";
import type { HelpView } from "../view-models";
import { getShop, projectNow } from "./composition.server";
import { readCustomerId } from "./http.server";
import { findSubscription } from "./state.server";

const CANCEL_HREF = "/cancel";

/** The help page is open to anyone. It offers Cancel only when cancelling is possible. */
export function helpPage(request: Request): HelpView {
  const shop = getShop();
  projectNow(shop);
  const subscription = findSubscription(shop.state, readCustomerId(request));
  if (subscription && cancellable(subscription)) {
    return { cancelHref: CANCEL_HREF };
  }
  return {};
}
