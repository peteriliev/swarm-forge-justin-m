import { buildScheduled, type DeliveryDeps } from "./delivery";
import {
  ERROR_NOT_EDITABLE,
  EVENT_PAUSED,
  EVENT_RESUMED,
  PAUSE_REASON,
  STATUS_ACTIVE,
  STATUS_CANCELLED,
  STATUS_PAUSED,
  STATUS_SCHEDULED,
} from "./market";
import { cutoffInstant, nextWindow } from "./offer";
import type { SubscriptionStore } from "./ports";
import type { DeliveryOrder, DeliveryWindow, Frequency, Subscription } from "./types";

export type PauseDeps = DeliveryDeps & { subscriptions: SubscriptionStore };

export type PauseResult = { ok: true } | { ok: false; error: string };

/** Pauses an Active subscription. A Scheduled open order is cancelled; a locked one continues. */
export function pauseSubscription(
  subscription: Subscription,
  open: DeliveryOrder | undefined,
  deps: PauseDeps,
): PauseResult {
  if (subscription.status !== STATUS_ACTIVE) {
    return { ok: false, error: ERROR_NOT_EDITABLE };
  }
  if (open?.status === STATUS_SCHEDULED) {
    deps.deliveries.save({ ...open, status: STATUS_CANCELLED, reason: PAUSE_REASON });
  }
  deps.subscriptions.save({ ...subscription, status: STATUS_PAUSED });
  deps.outbox.append(EVENT_PAUSED);
  return { ok: true };
}

/** Resumes a Paused subscription. With no open order it schedules the next standard window. */
export function resumeSubscription(
  subscription: Subscription,
  open: DeliveryOrder | undefined,
  now: Date,
  deps: PauseDeps,
): PauseResult {
  const profile = deps.profiles.find(subscription.customerId);
  if (subscription.status !== STATUS_PAUSED || !profile) {
    return { ok: false, error: ERROR_NOT_EDITABLE };
  }
  if (!open) {
    const window = resumeWindow(subscription.standardOrder.window, subscription.standardOrder.frequency, now);
    deps.deliveries.save(buildScheduled(window, subscription, profile, deps));
  }
  deps.subscriptions.save({ ...subscription, status: STATUS_ACTIVE });
  deps.outbox.append(EVENT_RESUMED);
  return { ok: true };
}

/** The first standard window whose cut-off is strictly after now. */
export function resumeWindow(standard: DeliveryWindow, frequency: Frequency, now: Date): DeliveryWindow {
  let window = standard;
  while (cutoffInstant(window.start).getTime() <= now.getTime()) {
    window = nextWindow(window, frequency);
  }
  return window;
}
