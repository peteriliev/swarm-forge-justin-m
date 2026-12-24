import { MONTH_INDEX_OFFSET } from "../domain/market";
import type { CivilDate, DeliveryWindow, Estimate } from "../domain/types";
import type { PriceView } from "../view-models";

const PENCE_PER_POUND = 100;
const DECIMAL_WIDTH = 2;
const GBP_SYMBOL = "£";
const UNICODE_MINUS = "\u2212";
const FREE_LABEL = "Free";
const CUTOFF_CLOCK = "00:00";
const WINDOW_JOIN = " through ";
const SHORT_MONTHS = [
  "Jan",
  "Feb",
  "Mar",
  "Apr",
  "May",
  "Jun",
  "Jul",
  "Aug",
  "Sep",
  "Oct",
  "Nov",
  "Dec",
] as const;

/** Formats integer pence as GBP, with a unicode minus before the symbol. */
export function formatGbp(pence: number): string {
  const negative = pence < 0;
  const absolute = Math.abs(pence);
  const pounds = Math.trunc(absolute / PENCE_PER_POUND);
  const remainder = absolute % PENCE_PER_POUND;
  const amount = `${GBP_SYMBOL}${pounds}.${padded(remainder)}`;
  if (!negative) {
    return amount;
  }
  return `${UNICODE_MINUS}${amount}`;
}

/** Renders shipping. A zero amount is Free. */
export function formatShipping(pence: number): string {
  return formatFreeAmount(pence);
}

/** Renders a zero amount as Free and every other amount as GBP. */
export function formatFreeAmount(pence: number): string {
  if (pence === 0) {
    return FREE_LABEL;
  }
  return formatGbp(pence);
}

/** Formats a civil date as a non-zero-padded day, short month, and year. */
export function formatCivilDate(date: CivilDate): string {
  const month = SHORT_MONTHS[date.month - MONTH_INDEX_OFFSET] ?? "";
  return `${date.day} ${month} ${date.year}`;
}

/** Formats a civil date as yyyy-mm-dd. */
export function formatIsoDate(date: CivilDate): string {
  const month = String(date.month).padStart(DECIMAL_WIDTH, "0");
  const day = String(date.day).padStart(DECIMAL_WIDTH, "0");
  return `${date.year}-${month}-${day}`;
}

/** Joins the window start and end with the word through. */
export function formatWindow(window: DeliveryWindow): string {
  return `${formatCivilDate(window.start)}${WINDOW_JOIN}${formatCivilDate(window.end)}`;
}

/** Formats the cut-off as a London civil date at 00:00. */
export function formatCutoff(date: CivilDate): string {
  return `${formatCivilDate(date)} at ${CUTOFF_CLOCK}`;
}

/** Formats an estimate for the review and dashboard. */
export function priceView(estimate: Estimate): PriceView {
  return {
    standard: formatGbp(estimate.standardPence),
    commitment: formatGbp(-estimate.commitmentPence),
    subtotal: formatGbp(estimate.subtotalPence),
    tax: formatGbp(estimate.taxPence),
    shipping: formatShipping(estimate.shippingPence),
    total: formatGbp(estimate.totalPence),
  };
}

function padded(remainder: number): string {
  return String(remainder).padStart(DECIMAL_WIDTH, "0");
}
