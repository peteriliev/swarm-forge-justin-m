import { cutoffInstant } from "./offer";
import { ERROR_LOCKED, STATUS_PROCESSING, STATUS_SCHEDULED } from "./market";
import type { DeliveryOrder } from "./types";

/** Turns a Scheduled order into Processing from the cut-off instant onward. */
export function lockIfDue(order: DeliveryOrder, now: Date): DeliveryOrder {
  if (order.status !== STATUS_SCHEDULED) {
    return order;
  }
  if (now.getTime() < cutoffInstant(order.window.start).getTime()) {
    return order;
  }
  return { ...order, status: STATUS_PROCESSING };
}

/** Refuses a change to an order that is no longer Scheduled. */
export function lockedError(order: DeliveryOrder): string | undefined {
  if (order.status === STATUS_SCHEDULED) {
    return undefined;
  }
  return ERROR_LOCKED;
}
