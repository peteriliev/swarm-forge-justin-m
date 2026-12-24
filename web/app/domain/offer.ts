import { addCalendarDays, londonCivilDate, londonMidnight } from "./civil-date";
import {
  DECEMBER,
  FOLLOWING_DAYS,
  FREQUENCY_BIWEEKLY,
  FREQUENCY_MONTHLY,
  FIRST_OF_MONTH,
  JANUARY,
  LEAD_DAYS,
  WINDOW_EXTRA_DAYS,
} from "./market";
import type { CivilDate, DeliveryWindow, Frequency } from "./types";

/** Returns the only monthly start on or after the London day seven days ahead. */
export function offeredStart(instant: Date): CivilDate {
  const earliest = addCalendarDays(londonCivilDate(instant), LEAD_DAYS);
  return firstOfMonthOnOrAfter(earliest);
}

/** Returns the offered window and the civil cut-off for an instant. */
export function deliveryWindow(instant: Date): DeliveryWindow {
  return windowFromStart(offeredStart(instant));
}

/** The offered window, moved on while its cut-off has already passed or is exactly now. */
export function openWindow(instant: Date): DeliveryWindow {
  const offered = deliveryWindow(instant);
  if (cutoffInstant(offered.start).getTime() > instant.getTime()) {
    return offered;
  }
  return nextWindow(offered, FREQUENCY_MONTHLY);
}

/** Returns the window one cadence step (14 days) after the given window. */
export function followingWindow(window: DeliveryWindow): DeliveryWindow {
  return windowFromStart(addCalendarDays(window.start, FOLLOWING_DAYS));
}

/** Returns the window after this one: the next 1st monthly, or 14 days later bi-weekly. */
export function nextWindow(window: DeliveryWindow, frequency: Frequency): DeliveryWindow {
  if (frequency === FREQUENCY_BIWEEKLY) {
    return followingWindow(window);
  }
  return windowFromStart(sameDayNextMonth(window.start));
}

/** Returns 00:00 Europe/London seven calendar days before the window start. */
export function cutoffInstant(start: CivilDate): Date {
  return londonMidnight(addCalendarDays(start, -LEAD_DAYS));
}

/** Returns the window that starts on a date: three days long, cut off seven days before. */
export function windowFromStart(start: CivilDate): DeliveryWindow {
  return {
    start,
    end: addCalendarDays(start, WINDOW_EXTRA_DAYS),
    cutoff: addCalendarDays(start, -LEAD_DAYS),
  };
}

function firstOfMonthOnOrAfter(date: CivilDate): CivilDate {
  if (date.day === FIRST_OF_MONTH) {
    return date;
  }
  return firstOfNextMonth(date);
}

function firstOfNextMonth(date: CivilDate): CivilDate {
  if (date.month === DECEMBER) {
    return { year: date.year + 1, month: JANUARY, day: FIRST_OF_MONTH };
  }
  return { year: date.year, month: date.month + 1, day: FIRST_OF_MONTH };
}

function sameDayNextMonth(date: CivilDate): CivilDate {
  if (date.month === DECEMBER) {
    return { year: date.year + 1, month: JANUARY, day: date.day };
  }
  return { year: date.year, month: date.month + 1, day: date.day };
}
