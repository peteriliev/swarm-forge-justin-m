import { CHARGED_TOTAL_PREFIX, ESTIMATED_TOTAL_PREFIX, LOAD_MORE, NO_DELIVERIES } from "../copy";
import type { HistoryRow } from "../domain/history";
import type { HistoryRowView, HistoryView } from "../view-models";
import { formatGbp, formatWindow, priceView } from "./format.server";
import { lineViews } from "./present.server";

const MORE_HREF = "/history?all=1";

/** The history page for a customer with no subscription. */
export function presentNoHistory(): HistoryView {
  return { message: NO_DELIVERIES, rows: [], moreLabel: LOAD_MORE };
}

/** The history rows, and the link to the rest when some were left out. */
export function presentHistory(rows: HistoryRow[], more: boolean): HistoryView {
  return {
    rows: rows.map(rowView),
    moreHref: more ? MORE_HREF : undefined,
    moreLabel: LOAD_MORE,
  };
}

function rowView(row: HistoryRow): HistoryRowView {
  return {
    windowLabel: formatWindow(row.order.window),
    status: row.order.status,
    totalLabel: `${totalPrefix(row)}${formatGbp(row.estimate.totalPence)}`,
    lines: lineViews(row.lines),
    prices: priceView(row.estimate),
  };
}

function totalPrefix(row: HistoryRow): string {
  if (row.captured) {
    return CHARGED_TOTAL_PREFIX;
  }
  return ESTIMATED_TOTAL_PREFIX;
}
