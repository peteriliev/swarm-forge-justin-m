import { daysBetween } from "./civil-date";
import { MAX_GAP_DAYS, PAUSE_REASON, STATUS_DELIVERED } from "./market";
import type { CivilDate, DeliveryOrder } from "./types";

/** The start the 90 day gap is measured from: the last delivered order, else the open order's standard start. */
export function gapBase(orders: readonly DeliveryOrder[], open: DeliveryOrder): CivilDate {
  const delivered = sincePause(orders).filter((order) => order.status === STATUS_DELIVERED).at(-1);
  if (delivered) {
    return delivered.window.start;
  }
  return open.standardWindow.start;
}

/** True when a start is at most 90 days after the base. */
export function withinMaxGap(base: CivilDate, start: CivilDate): boolean {
  return daysBetween(base, start) <= MAX_GAP_DAYS;
}

function sincePause(orders: readonly DeliveryOrder[]): readonly DeliveryOrder[] {
  const paused = orders.map((order) => order.reason).lastIndexOf(PAUSE_REASON);
  return orders.slice(paused + 1);
}
