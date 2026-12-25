import { londonCivilDate } from "../domain/civil-date";
import {
  CARTONS_FIELD_SUFFIX,
  ADJUST_LABEL,
  REACTIVATED_HEADING,
  REACTIVATED_SENTENCE,
  PAUSED_IDLE_MESSAGE,
  HOLD_EXPIRED_MESSAGE,
  AMOUNT_REFUNDED_PREFIX,
  DELIVERY_FAILED_NOTICE,
  REACTIVATE_LINK,
  REACTIVATE_ONHOLD_LINK,
  CANCELLED_MESSAGE,
  CANCEL_PENDING_NOTICE,
  CARD_EXPIRY_WARNING,
  CHANGE_ORDER_LINK,
  CHANGED_DATES_SENTENCE,
  CHANGED_FREQUENCY_SENTENCE,
  CONFIRMED_SENTENCE,
  DASHBOARD_HEADING,
  AMOUNT_CHARGED_PREFIX,
  DASHBOARD_LINK,
  RESCHEDULE_RANGE_PREFIX,
  RESUME_WORD,
  SKIP_BUTTON,
  SKIP_LIMIT_NOTE,
  SKIP_LINK,
  SKIP_WARNING,
  SKIPPED_SENTENCE,
  RESCHEDULED_SENTENCE,
  DISPATCHED_NOTICE,
  PAYMENT_DECLINED,
  PAYMENT_FAILED_NOTICE,
  PAYMENT_PAID,
  EDIT_UNTIL_PREFIX,
  EDITED_SENTENCE,
  FOLLOWING_DELIVERY_NOTICE,
  ORDER_STATUS_PREFIX,
  PROCESSING_NOTICE,
  ESTIMATE_HELPER,
  LATER_DELIVERIES,
  MARKETING_CHECKBOX,
  BIWEEKLY_HINT,
  BIWEEKLY_LABEL,
  BIWEEKLY_LATER,
  FOLLOWING_CUTOFF,
  FOLLOWING_WINDOW,
  MONTHLY_HINT,
  MONTHLY_LABEL,
  NO_SUBSCRIPTION,
  ORDER_CONFIRMED,
  PROMO_HEADING,
  PROMO_LINK,
  STICKS_LABEL,
  TERMS_CHECKBOX,
} from "../copy";
import { FLAVOURS, flavourBySku, flavoursOfTypes } from "../domain/flavours";
import { lockedError } from "../domain/lock";
import { rescheduleRange } from "../domain/reschedule";
import type { ScheduleChanges } from "../domain/change-schedule";
import type { SkipOptions } from "../domain/skip";
import { standardQuantities } from "../domain/change-items";
import { changeable } from "../domain/cancel";
import { editable, heldFlavourNotices, isHeld } from "../domain/stock-hold";
import { reactivatable } from "../domain/reactivate";
import { observeToken } from "../domain/payment";
import { sameAddress, shipToSummary } from "../domain/address";
import { followingWindow } from "../domain/offer";
import { cartonsText, countText, mixEstimate, mixLines, PRODUCT_TYPES, type PriceLookup, totalCartons, type Quantities } from "../domain/mix";
import type { CataloguePort, StockPort } from "../domain/ports";
import {
  ERROR_ALREADY_SUBSCRIBED,
  ERROR_MAX_SKIP,
  FREQUENCY_BIWEEKLY,
  FREQUENCY_MONTHLY,
  MARKETING_NO,
  MARKETING_YES,
  METHOD_NONE,
  STATUS_NONE,
  STATUS_ON_HOLD,
  STATUS_PAUSED,
  STATUS_DELIVERED,
  STATUS_DISPATCHED,
  STATUS_SCHEDULED,
  STICKS_SKU,
  TERMS_VERSION,
} from "../domain/market";
import type { Address, CivilDate, DeliveryOrder, DeliveryWindow, Estimate, Frequency, OrderLine, CardToken, PaymentToken, Subscription } from "../domain/types";
import type {
  ConfirmationView,
  DashboardView,
  ChangeDateView,
  ChangedView,
  DateView,
  EditedView,
  FollowingView,
  FrequencyView,
  ItemRow,
  ItemsView,
  LineView,
  ObserveRow,
  ObserveView,
  RescheduledView,
  RescheduleView,
  SkipView,
  ReviewView,
  TypeView,
} from "../view-models";
import { formatCivilDate, formatCutoff, formatGbp, formatIsoDate, formatFreeAmount, formatWindow, priceView } from "./format.server";
import { findDelivery, findSubscription, listOrders, type ShopState } from "./state.server";

const OBSERVE_DRAFT_QUANTITY = "Draft quantity ";
const PAID = "Paid";
const DECLINED = "Declined";
const OBSERVE_REFUNDS = "Refund calls";
const OBSERVE_LAST_REFUND = "Last refunded amount";
const OBSERVE_LAST_CAPTURED = "Last captured amount";
const OBSERVE_SHIPMENTS = "Shipment events";
const OBSERVE_STANDARD_START = "Standard window start";
const OBSERVE_CANCEL_REASON = "Cancelled order reason";
const OBSERVE_ORDERS = "Orders";
const OBSERVE_DELIVERED_TOTAL = "Delivered order snapshot total";
const OBSERVE_OPEN_ORDER = "Open order status";
const OBSERVE_STANDARD_QUANTITY = "Standard order quantity ";
const OBSERVE_ADDRESS_COPIED = "Locked order address copies delivery details";
const OBSERVE_CAPTURE = "Capture calls";
const OBSERVE_OUTBOX = "Outbox";
const OBSERVE_PROFILE_SHIP_TO = "Profile ship-to";
const OBSERVE_OPEN_SHIP_TO = "Open order ship-to";
const OBSERVE_PROFILE_METHOD = "Profile payment method";
const OBSERVE_OPEN_METHOD = "Open order payment method";
const OBSERVE_CAPTURED_METHOD = "Last captured payment method";
const OBSERVE_PROFILE_BILLING = "Profile billing address";
const OBSERVE_OPEN_BILLING = "Open order billing address";
const OBSERVE_CANCEL_PENDING = "Cancellation pending";
const OBSERVE_HOLD_STARTED = "Hold started";
const OBSERVE_STATUS = "Status";
const OBSERVE_TERMS = "Terms version";
const OBSERVE_MARKETING = "Marketing opt-in";
const OBSERVE_REFERENCE = "Reference";
const OBSERVE_SUBSCRIPTIONS = "Subscriptions";
const DASHBOARD_HREF = "/dashboard";
const RESCHEDULE_HREF = "/reschedule";
const SKIP_HREF = "/skip";
const EDIT_HREF = "/edit/type";
const CHANGE_HREF = "/change/frequency";
const CHANGE_ITEMS_HREF = "/change/items";
const LANDING_HREF = "/";
const DETAILS_HREF = "/details";
const HISTORY_HREF = "/history";
const HELP_HREF = "/help";
const RESUME_HREF = "/resume";
const REACTIVATE_HREF = "/reactivate";
const IDLE_MESSAGE: Partial<Record<string, string>> = {
  Paused: PAUSED_IDLE_MESSAGE,
  Inactive: CANCELLED_MESSAGE,
  OnHold: DELIVERY_FAILED_NOTICE,
};
const REACTIVATE_LABEL: Partial<Record<string, string>> = {
  Inactive: REACTIVATE_LINK,
  OnHold: REACTIVATE_ONHOLD_LINK,
};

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
  ports: { stock: StockPort; catalogue: CataloguePort },
  frequency: Frequency,
): ItemsView {
  return {
    rows: flavoursOfTypes(types).map((flavour) => itemRow(flavour, quantities, ports.stock)),
    countLabel: countText(totalCartons(quantities), frequency),
    lines: lineViews(mixLines(quantities, ports.catalogue.price)),
    prices: priceView(mixEstimate(quantities, ports.catalogue.price)),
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
export function presentDate(window: DeliveryWindow, frequency: Frequency): DateView {
  return {
    startLabel: formatCivilDate(window.start),
    windowLabel: formatWindow(window),
    laterLabel: CADENCE_COPY[frequency].later,
    following: presentFollowing(window, frequency),
  };
}

/** Formats the frequency radios with their carton-range hints. */
export function presentFrequencies(selected: Frequency): FrequencyView {
  return {
    options: [
      frequencyOption(FREQUENCY_MONTHLY, MONTHLY_LABEL, MONTHLY_HINT, selected),
      frequencyOption(FREQUENCY_BIWEEKLY, BIWEEKLY_LABEL, BIWEEKLY_HINT, selected),
    ],
  };
}

/** Formats the next window and its cut-off. Monthly has none. */
export function presentFollowing(
  window: DeliveryWindow,
  frequency: Frequency,
): FollowingView | undefined {
  if (frequency !== FREQUENCY_BIWEEKLY) {
    return undefined;
  }
  const next = followingWindow(window);
  return {
    windowLabel: `${FOLLOWING_WINDOW}${formatWindow(next)}`,
    cutoffLabel: `${FOLLOWING_CUTOFF}${formatCutoff(next.cutoff)}`,
  };
}

function frequencyOption(
  value: Frequency,
  label: string,
  hint: string,
  selected: Frequency,
) {
  return { value, label, hint, checked: value === selected };
}

const CADENCE_COPY: Record<Frequency, { label: string; later: string }> = {
  monthly: { label: MONTHLY_LABEL, later: LATER_DELIVERIES },
  biweekly: { label: BIWEEKLY_LABEL, later: BIWEEKLY_LATER },
};

type ReviewInput = {
  fullName: string;
  token: CardToken;
  window: DeliveryWindow;
  lines: OrderLine[];
  estimate: Estimate;
  frequency: Frequency;
};

/** Formats the review page from the draft and today's catalogue estimate. */
export function presentReview(input: ReviewInput): ReviewView {
  return {
    fullName: input.fullName,
    brand: input.token.brand,
    last4: input.token.last4,
    frequencyLabel: CADENCE_COPY[input.frequency].label,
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
    helpHref: HELP_HREF,
  };
}

function idleCopy(subscription: Subscription): { message: string; label: string } {
  if (subscription.endReason) {
    return { message: HOLD_EXPIRED_MESSAGE, label: REACTIVATE_ONHOLD_LINK };
  }
  return {
    message: IDLE_MESSAGE[subscription.status] ?? PAUSED_IDLE_MESSAGE,
    label: REACTIVATE_LABEL[subscription.status] ?? REACTIVATE_ONHOLD_LINK,
  };
}

function refundLines(order: DeliveryOrder | undefined): string[] {
  if (!order) {
    return [];
  }
  return [
    `${ORDER_STATUS_PREFIX}${order.status}`,
    `${AMOUNT_REFUNDED_PREFIX}${formatGbp(priced(order).estimate.totalPence)}`,
  ];
}

/** Formats the dashboard of a Paused or Inactive subscription that has no open order. */
export function presentIdle(subscription: Subscription, undelivered?: DeliveryOrder): DashboardView {
  return {
    empty: false,
    idle: true,
    heading: DASHBOARD_HEADING,
    status: subscription.status,
    frequencyLabel: CADENCE_COPY[subscription.standardOrder.frequency].label,
    message: idleCopy(subscription).message,
    orderLines: refundLines(undelivered),
    detailsHref: DETAILS_HREF,
    historyHref: HISTORY_HREF,
    helpHref: HELP_HREF,
    resumeHref: valueWhen(subscription.status === STATUS_PAUSED, RESUME_HREF),
    reactivateHref: valueWhen(reactivatable(subscription), REACTIVATE_HREF),
    reactivateLabel: idleCopy(subscription).label,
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
export function presentDashboard(
  subscription: Subscription,
  delivery: DeliveryOrder,
  cardDue = false,
): DashboardView {
  return {
    empty: false,
    heading: DASHBOARD_HEADING,
    status: subscription.status,
    reference: subscription.id,
    frequencyLabel: CADENCE_COPY[delivery.frequency].label,
    windowLabel: formatWindow(delivery.window),
    cutoffLabel: formatCutoff(delivery.window.cutoff),
    rescheduleHref: valueWhen(delivery.status === STATUS_SCHEDULED && !isHeld(delivery), RESCHEDULE_HREF),
    editHref: valueWhen(editable(subscription, delivery), EDIT_HREF),
    changeHref: valueWhen(changeable(subscription), CHANGE_HREF),
    detailsHref: DETAILS_HREF,
    historyHref: HISTORY_HREF,
    helpHref: HELP_HREF,
    resumeHref: valueWhen(resumable(subscription), RESUME_HREF),
    reactivateHref: valueWhen(subscription.status === STATUS_ON_HOLD, REACTIVATE_HREF),
    cardWarning: valueWhen(cardDue, CARD_EXPIRY_WARNING),
    orderStatusLabel: `${ORDER_STATUS_PREFIX}${delivery.status}`,
    paymentLines: paymentLines(delivery),
    showTotal: !delivery.snapshot || delivery.payment !== PAID,
    notices: [...orderNotices(delivery), ...pendingNotice(subscription), ...heldFlavourNotices(delivery)],
    following: presentFollowing(delivery.standardWindow, delivery.frequency),
    lines: lineViews(priced(delivery).lines),
    prices: priceView(priced(delivery).estimate),
  };
}

/** Formats the date step of the change flow. */
export function presentChangeDate(frequency: Frequency, start: string): ChangeDateView {
  return {
    startValue: start,
    laterLabel: CADENCE_COPY[frequency].later,
    adjustHref: CHANGE_ITEMS_HREF,
    adjustLabel: ADJUST_LABEL,
    termsLabel: TERMS_CHECKBOX,
    termsValue: TERMS_VERSION,
  };
}

/** Formats the saved schedule: the sentences for what changed, the new window, lines and estimate. */
export function presentChanged(
  subscription: Subscription,
  changes: ScheduleChanges,
  price: PriceLookup,
): ChangedView {
  const standard = subscription.standardOrder;
  return {
    sentences: changeSentences(changes),
    cadenceLabel: CADENCE_COPY[standard.frequency].label,
    windowLabel: formatWindow(standard.window),
    cutoffLabel: formatCutoff(standard.window.cutoff),
    lines: lineViews(standard.lines),
    prices: priceView(mixEstimate(standardQuantities(standard.lines), price)),
    dashboardLabel: DASHBOARD_LINK,
    dashboardHref: DASHBOARD_HREF,
  };
}

function changeSentences(changes: ScheduleChanges): string[] {
  const sentences: string[] = [];
  if (changes.frequency) {
    sentences.push(CHANGED_FREQUENCY_SENTENCE);
  }
  if (changes.dates) {
    sentences.push(CHANGED_DATES_SENTENCE);
  }
  if (sentences.length === 0) {
    sentences.push(EDITED_SENTENCE);
  }
  return sentences;
}

/** Formats the standard order after an edit: its lines and today's estimate. */
export function presentEdited(subscription: Subscription, price: PriceLookup): EditedView {
  const lines = subscription.standardOrder.lines;
  return {
    sentence: EDITED_SENTENCE,
    lines: lineViews(lines),
    prices: priceView(mixEstimate(standardQuantities(lines), price)),
    dashboardLabel: DASHBOARD_LINK,
    dashboardHref: DASHBOARD_HREF,
  };
}

function valueWhen(condition: boolean, value: string): string | undefined {
  if (condition) {
    return value;
  }
  return undefined;
}

/** Formats the reschedule page: the allowed range, or the lock message. */
export function presentReschedule(order: DeliveryOrder, base: CivilDate): RescheduleView {
  const error = lockedError(order);
  if (error) {
    return { form: false, message: error };
  }
  const range = rescheduleRange(order, base);
  return {
    form: true,
    rangeLabel: `${RESCHEDULE_RANGE_PREFIX}${formatCivilDate(range.earliest)} and ${formatCivilDate(range.latest)}.`,
    skipHref: SKIP_HREF,
    skipLabel: SKIP_LINK,
  };
}

/** Formats the revised window and cut-off after a reschedule. */
export function presentRescheduled(order: DeliveryOrder): RescheduledView {
  return presentRevised(order, RESCHEDULED_SENTENCE);
}

/** Formats the new window and cut-off after a skip. */
export function presentSkipped(order: DeliveryOrder): RescheduledView {
  return presentRevised(order, SKIPPED_SENTENCE);
}

/** Formats the skip page: the choices, the limit notes, or the lock message. */
export function presentSkip(order: DeliveryOrder, options: SkipOptions): SkipView {
  const error = lockedError(order);
  if (error) {
    return { kind: "locked", message: error };
  }
  if (options.choices.length === 0) {
    return { kind: "exhausted", notes: [ERROR_MAX_SKIP, SKIP_LIMIT_NOTE] };
  }
  return {
    kind: "choices",
    warning: options.hidden ? SKIP_WARNING : undefined,
    options: options.choices.map((choice) => ({
      value: choice.length,
      label: `${choice.length}, ${RESUME_WORD} ${formatCivilDate(choice.start)}`,
    })),
    buttonLabel: SKIP_BUTTON,
  };
}

function presentRevised(order: DeliveryOrder, sentence: string): RescheduledView {
  return {
    sentence,
    windowLabel: formatWindow(order.window),
    cutoffLabel: formatCutoff(order.window.cutoff),
    dashboardLabel: DASHBOARD_LINK,
    dashboardHref: DASHBOARD_HREF,
  };
}

function priced(delivery: DeliveryOrder): { lines: OrderLine[]; estimate: Estimate } {
  if (delivery.payment === PAID && delivery.snapshot) {
    return delivery.snapshot;
  }
  return delivery;
}

function paymentLines(delivery: DeliveryOrder): string[] {
  if (delivery.payment === PAID) {
    return [PAYMENT_PAID, `${AMOUNT_CHARGED_PREFIX}${formatGbp(priced(delivery).estimate.totalPence)}`];
  }
  if (delivery.payment === DECLINED) {
    return [PAYMENT_DECLINED, PAYMENT_FAILED_NOTICE];
  }
  return [];
}

function resumable(subscription: Subscription): boolean {
  return subscription.status === STATUS_PAUSED && !subscription.cancelPending;
}

function pendingNotice(subscription: Subscription): string[] {
  if (subscription.cancelPending) {
    return [CANCEL_PENDING_NOTICE];
  }
  return [];
}

function orderNotices(delivery: DeliveryOrder): string[] {
  if (delivery.status === STATUS_SCHEDULED) {
    return [`${EDIT_UNTIL_PREFIX}${formatCutoff(delivery.window.cutoff)}.`];
  }
  if (delivery.status === STATUS_DISPATCHED) {
    return [DISPATCHED_NOTICE];
  }
  return [PROCESSING_NOTICE, FOLLOWING_DELIVERY_NOTICE];
}

/** Formats the confirmation page. */
export function presentConfirmation(
  subscription: Subscription,
  delivery: DeliveryOrder,
  reactivated: boolean,
): ConfirmationView {
  return {
    heading: reactivated ? REACTIVATED_HEADING : ORDER_CONFIRMED,
    sentence: reactivated ? REACTIVATED_SENTENCE : CONFIRMED_SENTENCE,
    note: valueWhen(reactivated, `A confirmation would be sent to ${subscription.customerId}@example.com.`),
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
  rows.push(...orderRows(state, subscription));
  if (subscription) {
    rows.push({ label: OBSERVE_REFERENCE, value: subscription.id });
  }
  return { rows };
}

function orderRows(state: ShopState, subscription: Subscription | undefined): ObserveRow[] {
  const delivery = subscription ? findDelivery(state, subscription.id) : undefined;
  return [
    { label: OBSERVE_OPEN_ORDER, value: delivery?.status ?? STATUS_NONE },
    { label: OBSERVE_HOLD_STARTED, value: holdStartedText(subscription) },
    { label: OBSERVE_CANCEL_PENDING, value: String(subscription?.cancelPending === true) },
    ...historyRows(state, subscription),
    { label: OBSERVE_STANDARD_START, value: standardStart(subscription) },
    ...standardRows(subscription),
    ...shipToRows(state, subscription, delivery),
    ...paymentRows(state, subscription, delivery),
    { label: OBSERVE_ADDRESS_COPIED, value: String(addressCopied(state, delivery)) },
  ];
}

function shipToRows(
  state: ShopState,
  subscription: Subscription | undefined,
  delivery: DeliveryOrder | undefined,
): ObserveRow[] {
  const profile = subscription ? state.profiles.get(subscription.customerId) : undefined;
  return [
    { label: OBSERVE_PROFILE_SHIP_TO, value: profile ? shipToSummary(profile.shipTo) : "" },
    { label: OBSERVE_OPEN_SHIP_TO, value: delivery ? shipToSummary(delivery.shipTo) : "" },
  ];
}

function paymentRows(
  state: ShopState,
  subscription: Subscription | undefined,
  delivery: DeliveryOrder | undefined,
): ObserveRow[] {
  const profile = subscription ? state.profiles.get(subscription.customerId) : undefined;
  const captured = state.captureTokens[state.captureTokens.length - 1];
  return [
    { label: OBSERVE_PROFILE_METHOD, value: tokenText(profile?.token) },
    { label: OBSERVE_OPEN_METHOD, value: tokenText(delivery?.token) },
    { label: OBSERVE_CAPTURED_METHOD, value: tokenText(captured) },
    { label: OBSERVE_PROFILE_BILLING, value: summaryText(profile?.billingAddress) },
    { label: OBSERVE_OPEN_BILLING, value: summaryText(delivery?.billingAddress) },
  ];
}

function tokenText(token: PaymentToken | undefined): string {
  if (!token) {
    return METHOD_NONE;
  }
  return observeToken(token);
}

function summaryText(address: Address | undefined): string {
  if (!address) {
    return "";
  }
  return shipToSummary(address);
}

function holdStartedText(subscription: Subscription | undefined): string {
  if (!subscription?.holdStarted) {
    return STATUS_NONE;
  }
  return formatIsoDate(londonCivilDate(new Date(subscription.holdStarted)));
}

function standardStart(subscription: Subscription | undefined): string {
  if (!subscription) {
    return "";
  }
  return formatCivilDate(subscription.standardOrder.window.start);
}

function historyRows(state: ShopState, subscription: Subscription | undefined): ObserveRow[] {
  const orders = subscription ? listOrders(state, subscription.id) : [];
  const delivered = orders.find((order) => order.status === STATUS_DELIVERED);
  return [
    { label: OBSERVE_ORDERS, value: orders.map((order) => order.status).join(", ") },
    { label: OBSERVE_CANCEL_REASON, value: orders.find((order) => order.reason)?.reason ?? STATUS_NONE },
    { label: OBSERVE_DELIVERED_TOTAL, value: String(delivered?.snapshot?.estimate.totalPence ?? 0) },
  ];
}

function standardRows(subscription: Subscription | undefined): ObserveRow[] {
  const lines = subscription?.standardOrder.lines ?? [];
  return FLAVOURS.map((flavour) => ({
    label: `${OBSERVE_STANDARD_QUANTITY}${flavour.label}`,
    value: String(lines.find((line) => line.sku === flavour.sku)?.quantity ?? 0),
  }));
}

function addressCopied(state: ShopState, delivery: DeliveryOrder | undefined): boolean {
  const profile = delivery ? state.profiles.get(delivery.customerId) : undefined;
  if (!delivery || !profile) {
    return false;
  }
  return sameAddress(delivery.shipTo, profile.shipTo) && sameAddress(delivery.billingAddress, profile.billingAddress);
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
    { label: OBSERVE_LAST_CAPTURED, value: String(state.captureAmounts.at(-1) ?? 0) },
    { label: OBSERVE_REFUNDS, value: String(state.refundLog.length) },
    { label: OBSERVE_LAST_REFUND, value: String(state.refundLog.at(-1)?.amountPence ?? 0) },
    { label: OBSERVE_SHIPMENTS, value: String(state.deliveryQueue.length) },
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

export function lineViews(lines: OrderLine[]): LineView[] {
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
