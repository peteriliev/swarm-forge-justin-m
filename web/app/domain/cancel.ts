import type { DeliveryDeps } from "./delivery";
import {
  CANCEL_REASON,
  ERROR_NOT_EDITABLE,
  EVENT_CANCELLED,
  STATUS_ACTIVE,
  STATUS_CANCELLED,
  STATUS_INACTIVE,
  STATUS_PAUSED,
  STATUS_SCHEDULED,
} from "./market";
import type { DeliveryOrder, Subscription } from "./types";

export type CancelDeps = Pick<DeliveryDeps, "deliveries" | "outbox" | "subscriptions">;

export type CancelResult = { ok: true } | { ok: false; error: string };

/** Cancels at once, or lets a Processing or Dispatched order finish first and ends after it. */
export function cancelSubscription(
  subscription: Subscription,
  open: DeliveryOrder | undefined,
  deps: CancelDeps,
): CancelResult {
  if (!cancellable(subscription)) {
    return { ok: false, error: ERROR_NOT_EDITABLE };
  }
  if (open && open.status !== STATUS_SCHEDULED) {
    deps.subscriptions.save({ ...subscription, cancelPending: true });
  } else {
    endNow(subscription, open, deps);
  }
  deps.outbox.append(EVENT_CANCELLED);
  return { ok: true };
}

/** True for an Active or Paused subscription with no cancellation pending. */
export function cancellable(subscription: Subscription): boolean {
  const open = subscription.status === STATUS_ACTIVE || subscription.status === STATUS_PAUSED;
  return open && !subscription.cancelPending;
}

function endNow(subscription: Subscription, open: DeliveryOrder | undefined, deps: CancelDeps): void {
  if (open) {
    deps.deliveries.save({ ...open, status: STATUS_CANCELLED, reason: CANCEL_REASON });
  }
  deps.subscriptions.save({ ...subscription, status: STATUS_INACTIVE, cancelPending: false });
}

/** True when Edit, Change, Pause and Cancel may be offered: Active and no cancellation pending. */
export function changeable(subscription: Subscription): boolean {
  return subscription.status === STATUS_ACTIVE && !subscription.cancelPending;
}
