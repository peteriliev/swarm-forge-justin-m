import { addCalendarDays } from "./civil-date";
import { buildScheduled, type DeliveryDeps } from "./delivery";
import { gapBase, withinMaxGap } from "./gap";
import { lockedError } from "./lock";
import {
  BIWEEKLY_SKIP_WEEKS,
  ERROR_MAX_SKIP,
  EVENT_SKIPPED,
  FREQUENCY_BIWEEKLY,
  MONTHLY_SKIP_LENGTHS,
  SKIP_REASON,
  STATUS_CANCELLED,
  WEEK_DAYS,
} from "./market";
import { nextWindow, windowFromStart } from "./offer";
import type { CivilDate, DeliveryOrder, DeliveryWindow, Frequency, Subscription } from "./types";

export type SkipChoice = { length: string; start: CivilDate };
export type SkipOptions = { choices: SkipChoice[]; hidden: boolean };
export type SkipResult = { ok: true; order: DeliveryOrder } | { ok: false; error: string };

/** The skip lengths whose resume start stays within 90 days, and whether any was hidden. */
export function skipOptions(
  order: DeliveryOrder,
  frequency: Frequency,
  base: CivilDate,
): SkipOptions {
  const all = candidates(order.standardWindow, frequency);
  const choices = all.filter((choice) => withinMaxGap(base, choice.start));
  return { choices, hidden: choices.length < all.length };
}

/** Cancels the open order and schedules one at the resume start. */
export function applySkip(
  order: DeliveryOrder,
  subscription: Subscription,
  orders: readonly DeliveryOrder[],
  length: string,
  deps: DeliveryDeps,
): SkipResult {
  const locked = lockedError(order);
  if (locked) {
    return { ok: false, error: locked };
  }
  const options = skipOptions(order, subscription.standardOrder.frequency, gapBase(orders, order));
  const choice = options.choices.find((item) => item.length === length);
  const profile = deps.profiles.find(order.customerId);
  if (!choice || !profile) {
    return { ok: false, error: ERROR_MAX_SKIP };
  }
  const resumed = buildScheduled(windowFromStart(choice.start), subscription, profile, deps);
  deps.deliveries.save({ ...order, status: STATUS_CANCELLED, reason: SKIP_REASON });
  deps.deliveries.save(resumed);
  deps.outbox.append(EVENT_SKIPPED);
  return { ok: true, order: resumed };
}

function candidates(window: DeliveryWindow, frequency: Frequency): SkipChoice[] {
  if (frequency === FREQUENCY_BIWEEKLY) {
    return BIWEEKLY_SKIP_WEEKS.map((weeks) => ({
      length: `${weeks} weeks`,
      start: addCalendarDays(window.start, weeks * WEEK_DAYS),
    }));
  }
  const first = nextWindow(window, frequency);
  const second = nextWindow(first, frequency);
  return [
    { length: MONTHLY_SKIP_LENGTHS[0], start: first.start },
    { length: MONTHLY_SKIP_LENGTHS[1], start: second.start },
  ];
}
