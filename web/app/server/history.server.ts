import { historyRows, pageRows } from "../domain/history";
import type { HistoryView } from "../view-models";
import { getShop, projectNow } from "./composition.server";
import { readCustomerId } from "./http.server";
import { presentHistory, presentNoHistory } from "./present-history.server";
import { findSubscription, listOrders } from "./state.server";

const ALL_PARAM = "all";
const ALL_VALUE = "1";

/** Lists the customer's orders, eight at first and all of them with ?all=1. */
export function historyPage(request: Request): HistoryView {
  const shop = getShop();
  projectNow(shop);
  const subscription = findSubscription(shop.state, readCustomerId(request));
  if (!subscription) {
    return presentNoHistory();
  }
  const rows = historyRows(subscription.id, listOrders(shop.state, subscription.id), shop.catalogue.price);
  const showAll = new URL(request.url).searchParams.get(ALL_PARAM) === ALL_VALUE;
  const page = pageRows(rows, showAll);
  return presentHistory(page.rows, page.more);
}
