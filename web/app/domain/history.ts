import { standardQuantities } from "./change-items";
import { mixEstimate, mixLines, type PriceLookup } from "./mix";
import type { CivilDate, DeliveryOrder, Estimate, OrderLine } from "./types";

export type HistoryRow = {
  order: DeliveryOrder;
  captured: boolean;
  lines: OrderLine[];
  estimate: Estimate;
};

export type HistoryPage<T> = { rows: T[]; more: boolean };

const FIRST_PAGE_ROWS = 8;
const YEAR_WEIGHT = 10_000;
const MONTH_WEIGHT = 100;

/** The subscription's orders, newest window first; the later-created order first for the same start. */
export function historyRows(
  subscriptionId: string,
  orders: readonly DeliveryOrder[],
  price: PriceLookup,
): HistoryRow[] {
  return orders
    .map((order, index) => ({ order, index }))
    .filter((entry) => entry.order.subscriptionId === subscriptionId)
    .sort((a, b) => startKey(b.order.window.start) - startKey(a.order.window.start) || b.index - a.index)
    .map((entry) => rowOf(entry.order, price));
}

/** The first eight rows, or all of them when asked, and whether more were left out. */
export function pageRows<T>(rows: readonly T[], showAll: boolean): HistoryPage<T> {
  if (showAll) {
    return { rows: [...rows], more: false };
  }
  return { rows: rows.slice(0, FIRST_PAGE_ROWS), more: rows.length > FIRST_PAGE_ROWS };
}

function startKey(start: CivilDate): number {
  return start.year * YEAR_WEIGHT + start.month * MONTH_WEIGHT + start.day;
}

function rowOf(order: DeliveryOrder, price: PriceLookup): HistoryRow {
  const paid = order.payment === "Paid" || order.payment === "Refunded";
  if (paid && order.snapshot) {
    return { order, captured: true, lines: order.snapshot.lines, estimate: order.snapshot.estimate };
  }
  const quantities = standardQuantities(order.lines);
  return { order, captured: false, lines: mixLines(quantities, price), estimate: mixEstimate(quantities, price) };
}
