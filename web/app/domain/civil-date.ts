import { LONDON_ZONE, MONTH_INDEX_OFFSET } from "./market";
import type { CivilDate } from "./types";

const MS_PER_MINUTE = 60_000;
const MS_PER_DAY = 86_400_000;
const ISO_DATE = /^(\d{4})-(\d{2})-(\d{2})$/;

/** Returns the Europe/London calendar day of an instant. */
export function londonCivilDate(instant: Date): CivilDate {
  const parts = londonParts(instant);
  return { year: parts.year, month: parts.month, day: parts.day };
}

/** Adds calendar days without using a 24-hour duration. */
export function addCalendarDays(date: CivilDate, days: number): CivilDate {
  const shifted = new Date(Date.UTC(date.year, date.month - MONTH_INDEX_OFFSET, date.day + days));
  return {
    year: shifted.getUTCFullYear(),
    month: shifted.getUTCMonth() + MONTH_INDEX_OFFSET,
    day: shifted.getUTCDate(),
  };
}

/** Counts signed calendar days from one civil date to another. */
export function daysBetween(from: CivilDate, to: CivilDate): number {
  return Math.round((utcDay(to) - utcDay(from)) / MS_PER_DAY);
}

/** Reads a real calendar date written as yyyy-mm-dd. */
export function parseCivilDate(text: string): CivilDate | undefined {
  const match = ISO_DATE.exec(text);
  if (!match) {
    return undefined;
  }
  const date = { year: Number(match[1]), month: Number(match[2]), day: Number(match[3]) };
  if (!civilDateEquals(date, addCalendarDays(date, 0))) {
    return undefined;
  }
  return date;
}

/** True when two civil dates are the same day. */
export function civilDateEquals(left: CivilDate, right: CivilDate): boolean {
  return left.year === right.year && left.month === right.month && left.day === right.day;
}

function utcDay(date: CivilDate): number {
  return Date.UTC(date.year, date.month - MONTH_INDEX_OFFSET, date.day);
}

/** Returns the UTC instant of 00:00 Europe/London on the civil date. */
export function londonMidnight(date: CivilDate): Date {
  const utcMidnight = new Date(Date.UTC(date.year, date.month - MONTH_INDEX_OFFSET, date.day));
  const offsetMinutes = londonOffsetMinutes(utcMidnight);
  return new Date(utcMidnight.getTime() - offsetMinutes * MS_PER_MINUTE);
}

type LondonParts = {
  year: number;
  month: number;
  day: number;
  hour: number;
  minute: number;
};

function londonParts(instant: Date): LondonParts {
  const formatted = new Intl.DateTimeFormat("en-GB", {
    timeZone: LONDON_ZONE,
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
    hourCycle: "h23",
  }).formatToParts(instant);
  return {
    year: partNumber(formatted, "year"),
    month: partNumber(formatted, "month"),
    day: partNumber(formatted, "day"),
    hour: partNumber(formatted, "hour"),
    minute: partNumber(formatted, "minute"),
  };
}

function londonOffsetMinutes(instant: Date): number {
  const parts = londonParts(instant);
  const asUtc = Date.UTC(
    parts.year,
    parts.month - MONTH_INDEX_OFFSET,
    parts.day,
    parts.hour,
    parts.minute,
  );
  return Math.round((asUtc - instant.getTime()) / MS_PER_MINUTE);
}

function partNumber(parts: Intl.DateTimeFormatPart[], type: string): number {
  const found = parts.find((part) => part.type === type);
  return Number(found?.value ?? "0");
}
