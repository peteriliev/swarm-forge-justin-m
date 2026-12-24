import { civilDateEquals, daysBetween, parseCivilDate } from "./civil-date";
import { standardQuantities, type ChangeDeps } from "./change-items";
import {
  ERROR_AFTER_CURRENT,
  ERROR_DATE_FORMAT,
  ERROR_DAY_RANGE,
  ERROR_NOT_EDITABLE,
  ERROR_TERMS_CHANGES,
  ERROR_TOO_SOON,
  EVENT_DATES_CHANGED,
  EVENT_FREQUENCY_CHANGED,
  EVENT_ORDER_CHANGED,
  FREQUENCY_MONTHLY,
  MAX_START_DAY,
  STATUS_ACTIVE,
  STATUS_SCHEDULED,
  TERMS_VERSION,
} from "./market";
import { mixEstimate, mixLines, validateMix, type Quantities } from "./mix";
import { cutoffInstant, windowFromStart } from "./offer";
import type { CivilDate, DeliveryOrder, Frequency, Subscription } from "./types";

export type ScheduleDraft = {
  frequency: Frequency;
  types: string[];
  quantities: Quantities;
  start: string;
  termsVersion: string;
};

export type ScheduleChanges = { frequency: boolean; dates: boolean; items: boolean };
export type ScheduleResult =
  | { ok: true; changes: ScheduleChanges }
  | { ok: false; error: string };

type Checked = { ok: true; start: CivilDate } | { ok: false; error: string };

/** Saves a new frequency, regular start and items, with the terms accepted again. */
export function changeSchedule(
  subscription: Subscription,
  open: DeliveryOrder | undefined,
  draft: ScheduleDraft,
  now: Date,
  deps: ChangeDeps,
): ScheduleResult {
  if (subscription.status !== STATUS_ACTIVE) {
    return { ok: false, error: ERROR_NOT_EDITABLE };
  }
  const checked = check(draft, open, now, subscription.standardOrder.window.start);
  if (!checked.ok) {
    return checked;
  }
  const changes = diff(subscription, draft, checked.start);
  persist(subscription, open, draft, checked.start, changes, deps);
  return { ok: true, changes };
}

function check(
  draft: ScheduleDraft,
  open: DeliveryOrder | undefined,
  now: Date,
  current: CivilDate,
): Checked {
  if (draft.termsVersion !== TERMS_VERSION) {
    return { ok: false, error: ERROR_TERMS_CHANGES };
  }
  const start = parseCivilDate(draft.start);
  if (!start) {
    return { ok: false, error: ERROR_DATE_FORMAT };
  }
  const error = validateMix(draft.types, draft.quantities, draft.frequency);
  if (error) {
    return { ok: false, error };
  }
  if (civilDateEquals(start, current)) {
    return { ok: true, start };
  }
  return checkStart(start, draft.frequency, open, now);
}

function checkStart(
  start: CivilDate,
  frequency: Frequency,
  open: DeliveryOrder | undefined,
  now: Date,
): Checked {
  if (cutoffInstant(start).getTime() <= now.getTime()) {
    return { ok: false, error: ERROR_TOO_SOON };
  }
  if (frequency === FREQUENCY_MONTHLY && start.day > MAX_START_DAY) {
    return { ok: false, error: ERROR_DAY_RANGE };
  }
  if (open && !isScheduled(open) && daysBetween(open.window.end, start) <= 0) {
    return { ok: false, error: ERROR_AFTER_CURRENT };
  }
  return { ok: true, start };
}

function diff(subscription: Subscription, draft: ScheduleDraft, start: CivilDate): ScheduleChanges {
  const standard = subscription.standardOrder;
  return {
    frequency: standard.frequency !== draft.frequency,
    dates: !civilDateEquals(standard.window.start, start),
    items: !sameQuantities(standardQuantities(standard.lines), draft.quantities),
  };
}

function persist(
  subscription: Subscription,
  open: DeliveryOrder | undefined,
  draft: ScheduleDraft,
  start: CivilDate,
  changes: ScheduleChanges,
  deps: ChangeDeps,
): void {
  if (!changes.frequency && !changes.dates && !changes.items) {
    return;
  }
  const window = windowFromStart(start);
  const price = deps.catalogue.price;
  const standard = subscription.standardOrder;
  deps.subscriptions.save({
    ...subscription,
    standardOrder: {
      frequency: draft.frequency,
      lines: changes.items ? mixLines(draft.quantities, price) : standard.lines,
      window: changes.dates ? window : standard.window,
    },
  });
  const updated = open && updatedOrder(open, draft, window, changes, deps);
  if (updated) {
    deps.deliveries.save(updated);
  }
  announce(changes, deps);
}

function updatedOrder(
  open: DeliveryOrder,
  draft: ScheduleDraft,
  window: DeliveryOrder["window"],
  changes: ScheduleChanges,
  deps: ChangeDeps,
): DeliveryOrder | undefined {
  if (!isScheduled(open)) {
    return lockedUpdate(open, window, changes);
  }
  const price = deps.catalogue.price;
  return {
    ...open,
    frequency: draft.frequency,
    lines: changes.items ? mixLines(draft.quantities, price) : open.lines,
    estimate: changes.items ? mixEstimate(draft.quantities, price) : open.estimate,
    window: changes.dates ? window : open.window,
    standardWindow: changes.dates ? window : open.standardWindow,
  };
}

function lockedUpdate(
  open: DeliveryOrder,
  window: DeliveryOrder["window"],
  changes: ScheduleChanges,
): DeliveryOrder | undefined {
  if (changes.dates) {
    return { ...open, nextWindow: window };
  }
  return undefined;
}

function announce(changes: ScheduleChanges, deps: ChangeDeps): void {
  if (changes.frequency) {
    deps.outbox.append(EVENT_FREQUENCY_CHANGED);
  }
  if (changes.dates) {
    deps.outbox.append(EVENT_DATES_CHANGED);
  }
  if (changes.items) {
    deps.outbox.append(EVENT_ORDER_CHANGED);
  }
}

function isScheduled(order: DeliveryOrder): boolean {
  return order.status === STATUS_SCHEDULED;
}

function sameQuantities(left: Quantities, right: Quantities): boolean {
  return JSON.stringify(positive(left)) === JSON.stringify(positive(right));
}

function positive(quantities: Quantities): [string, number][] {
  return Object.entries(quantities)
    .filter(([, quantity]) => quantity > 0)
    .sort(([a], [b]) => a.localeCompare(b));
}
