import {
  CARTONS_FIELD_SUFFIX,
  CHANGE_ORDER_LINK,
  CONFIRMED_SENTENCE,
  DASHBOARD_HEADING,
  DASHBOARD_LINK,
  ESTIMATE_HELPER,
  LATER_DELIVERIES,
  MARKETING_CHECKBOX,
  MONTHLY_LABEL,
  NO_SUBSCRIPTION,
  ORDER_CONFIRMED,
  PROMO_HEADING,
  PROMO_LINK,
  STICKS_LABEL,
  TERMS_CHECKBOX,
} from "../copy";
import { FLAVOURS, flavourBySku, flavoursOfTypes } from "../domain/flavours";
import { cartonsText, mixEstimate, mixLines, PRODUCT_TYPES, totalCartons, type Quantities } from "../domain/mix";
import type { StockPort } from "../domain/ports";
import {
  ERROR_ALREADY_SUBSCRIBED,
  MAX_CARTONS,
  MARKETING_NO,
  MARKETING_YES,
  STATUS_NONE,
  STICKS_SKU,
  TERMS_VERSION,
} from "../domain/market";
import type { DeliveryOrder, DeliveryWindow, Estimate, OrderLine, PaymentToken, Subscription } from "../domain/types";
import type {
  ConfirmationView,
  DashboardView,
  DateView,
  ItemRow,
  ItemsView,
  LineView,
  ObserveRow,
  ObserveView,
  ReviewView,
  TypeView,
} from "../view-models";
import { formatCivilDate, formatCutoff, formatFreeAmount, formatWindow, priceView } from "./format.server";
import { findSubscription, type ShopState } from "./state.server";

const OBSERVE_DRAFT_QUANTITY = "Draft quantity ";
const OBSERVE_CAPTURE = "Capture calls";
const OBSERVE_OUTBOX = "Outbox";
const OBSERVE_STATUS = "Status";
const OBSERVE_TERMS = "Terms version";
const OBSERVE_MARKETING = "Marketing opt-in";
const OBSERVE_REFERENCE = "Reference";
const OBSERVE_SUBSCRIPTIONS = "Subscriptions";
const DASHBOARD_HREF = "/dashboard";
const LANDING_HREF = "/";

/** Formats the product type checkboxes. */
export function presentTypes(selected: readonly string[]): TypeView {
  return {
    blocked: false,
    options: PRODUCT_TYPES.map((label) => ({ label, checked: selected.includes(label) })),
  };
}

/** Formats the items step: a field per flavour, the running count, and the estimate. */
export function presentItems(
  types: readonly string[],
  quantities: Quantities,
  stock: StockPort,
): ItemsView {
  return {
    rows: flavoursOfTypes(types).map((flavour) => itemRow(flavour, quantities, stock)),
    countLabel: `${totalCartons(quantities)} / ${MAX_CARTONS} cartons max`,
    lines: lineViews(mixLines(quantities)),
    prices: priceView(mixEstimate(quantities)),
  };
}

function itemRow(
  flavour: { sku: string; label: string },
  quantities: Quantities,
  stock: StockPort,
): ItemRow {
  return {
    sku: flavour.sku,
    label: flavour.label,
    fieldLabel: `${flavour.label}${CARTONS_FIELD_SUFFIX}`,
    quantity: String(quantities[flavour.sku] ?? 0),
    outOfStock: stock.available(flavour.sku) <= 0,
  };
}

/** Formats the single offered start for the date step. */
export function presentDate(window: DeliveryWindow): DateView {
  return {
    startLabel: formatCivilDate(window.start),
    windowLabel: formatWindow(window),
    laterLabel: LATER_DELIVERIES,
  };
}

type ReviewInput = {
  fullName: string;
  token: PaymentToken;
  window: DeliveryWindow;
  lines: OrderLine[];
  estimate: Estimate;
};

/** Formats the review page from the draft and today's catalogue estimate. */
export function presentReview(input: ReviewInput): ReviewView {
  return {
    fullName: input.fullName,
    brand: input.token.brand,
    last4: input.token.last4,
    frequencyLabel: MONTHLY_LABEL,
    windowLabel: formatWindow(input.window),
    lines: lineViews(input.lines),
    prices: priceView(input.estimate),
    helper: ESTIMATE_HELPER,
    termsLabel: TERMS_CHECKBOX,
    termsValue: TERMS_VERSION,
    marketingLabel: MARKETING_CHECKBOX,
  };
}

/** Formats the dashboard when this customer has no subscription yet. */
export function presentEmptyDashboard(): DashboardView {
  return {
    empty: true,
    heading: DASHBOARD_HEADING,
    message: NO_SUBSCRIPTION,
    promoHeading: PROMO_HEADING,
    promoLabel: PROMO_LINK,
    promoHref: LANDING_HREF,
  };
}

/** Formats the notice that this customer already has one subscription. */
export function presentBlockedConfigurator(): TypeView {
  return {
    blocked: true,
    message: ERROR_ALREADY_SUBSCRIBED,
    changeLabel: CHANGE_ORDER_LINK,
    changeHref: DASHBOARD_HREF,
  };
}

/** Formats the dashboard from the stored delivery copy. */
export function presentDashboard(subscription: Subscription, delivery: DeliveryOrder): DashboardView {
  return {
    empty: false,
    heading: DASHBOARD_HEADING,
    status: subscription.status,
    reference: subscription.id,
    frequencyLabel: MONTHLY_LABEL,
    windowLabel: formatWindow(delivery.window),
    cutoffLabel: formatCutoff(delivery.window.cutoff),
    lines: lineViews(delivery.lines),
    prices: priceView(delivery.estimate),
  };
}

/** Formats the confirmation page. */
export function presentConfirmation(
  subscription: Subscription,
  delivery: DeliveryOrder,
): ConfirmationView {
  return {
    heading: ORDER_CONFIRMED,
    sentence: CONFIRMED_SENTENCE,
    reference: subscription.id,
    prices: priceView(delivery.estimate),
    dashboardLabel: DASHBOARD_LINK,
    dashboardHref: DASHBOARD_HREF,
  };
}

/** Builds the observe definition list. It has no profile or card fields. */
export function presentObserve(state: ShopState, customerId: string | undefined): ObserveView {
  const subscription = findSubscription(state, customerId);
  const rows = baseRows(state, subscription);
  rows.push(countRow(state, customerId));
  rows.push(...draftRows(state, customerId));
  if (subscription) {
    rows.push({ label: OBSERVE_REFERENCE, value: subscription.id });
  }
  return { rows };
}

function draftRows(state: ShopState, customerId: string | undefined): ObserveRow[] {
  const draft = customerId ? state.drafts.get(customerId) : undefined;
  return FLAVOURS.map((flavour) => ({
    label: `${OBSERVE_DRAFT_QUANTITY}${flavour.label}`,
    value: String(draft?.quantities?.[flavour.sku] ?? 0),
  }));
}

function countRow(state: ShopState, customerId: string | undefined): ObserveRow {
  return { label: OBSERVE_SUBSCRIPTIONS, value: String(countFor(state, customerId)) };
}

function countFor(state: ShopState, customerId: string | undefined): number {
  if (!customerId) {
    return 0;
  }
  return [...state.subscriptions.values()].filter((item) => item.customerId === customerId).length;
}

function baseRows(state: ShopState, subscription: Subscription | undefined): ObserveRow[] {
  return [
    { label: OBSERVE_CAPTURE, value: String(state.captureLog.length) },
    { label: OBSERVE_OUTBOX, value: state.outbox.join(" ") },
    { label: OBSERVE_STATUS, value: subscription?.status ?? STATUS_NONE },
    { label: OBSERVE_TERMS, value: subscription?.termsVersion ?? "" },
    { label: OBSERVE_MARKETING, value: marketingValue(subscription) },
  ];
}

function marketingValue(subscription: Subscription | undefined): string {
  if (!subscription) {
    return "";
  }
  if (subscription.marketingOptIn) {
    return MARKETING_YES;
  }
  return MARKETING_NO;
}

function lineViews(lines: OrderLine[]): LineView[] {
  return lines.map(lineView);
}

function lineView(line: OrderLine): LineView {
  if (line.sku === STICKS_SKU) {
    return sticksView(line);
  }
  return flavourView(line);
}

function flavourView(line: OrderLine): LineView {
  return {
    label: flavourBySku(line.sku)?.label ?? line.sku,
    quantityLabel: cartonsText(line.quantity),
  };
}

function sticksView(line: OrderLine): LineView {
  return {
    label: STICKS_LABEL,
    quantityLabel: String(line.quantity),
    priceLabel: formatFreeAmount(line.unitPence),
  };
}
