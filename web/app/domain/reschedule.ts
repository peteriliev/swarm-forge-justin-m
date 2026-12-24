import { addCalendarDays, daysBetween, parseCivilDate } from "./civil-date";
import { withinMaxGap } from "./gap";
import { lockedError } from "./lock";
import {
  ERROR_DATE_FORMAT,
  ERROR_MAX_DELAY,
  ERROR_TOO_SOON,
  MAX_GAP_DAYS,
  MAX_RESCHEDULE_DAYS,
} from "./market";
import { cutoffInstant, windowFromStart } from "./offer";
import type { CivilDate, DeliveryOrder } from "./types";

export type RescheduleResult = { ok: true; order: DeliveryOrder } | { ok: false; error: string };

/** The earliest and latest start a customer may pick for this cycle. */
export function rescheduleRange(
  order: DeliveryOrder,
  base: CivilDate,
): { earliest: CivilDate; latest: CivilDate } {
  const standard = order.standardWindow.start;
  const cap = addCalendarDays(base, MAX_GAP_DAYS);
  return {
    earliest: addCalendarDays(standard, -MAX_RESCHEDULE_DAYS),
    latest: addCalendarDays(standard, Math.min(MAX_RESCHEDULE_DAYS, daysBetween(standard, cap))),
  };
}

/** Moves a Scheduled order to a new start within 7 days of its standard start. */
export function rescheduleOrder(
  order: DeliveryOrder,
  text: string,
  now: Date,
  base: CivilDate,
): RescheduleResult {
  const locked = lockedError(order);
  if (locked) {
    return { ok: false, error: locked };
  }
  const start = parseCivilDate(text);
  if (!start) {
    return { ok: false, error: ERROR_DATE_FORMAT };
  }
  const error = startError(order, start, now, base);
  if (error) {
    return { ok: false, error };
  }
  return { ok: true, order: { ...order, window: windowFromStart(start) } };
}

function startError(
  order: DeliveryOrder,
  start: CivilDate,
  now: Date,
  base: CivilDate,
): string | undefined {
  const moved = Math.abs(daysBetween(order.standardWindow.start, start));
  if (moved > MAX_RESCHEDULE_DAYS || !withinMaxGap(base, start)) {
    return ERROR_MAX_DELAY;
  }
  if (cutoffInstant(start).getTime() <= now.getTime()) {
    return ERROR_TOO_SOON;
  }
  return undefined;
}
