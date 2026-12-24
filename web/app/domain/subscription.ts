import {
  STATUS_ACTIVE,
  STATUS_INACTIVE,
  STATUS_ON_HOLD,
  STATUS_PAUSED,
} from "./market";
import type { Subscription, SubscriptionStatus } from "./types";

const STORED_STATUSES: readonly SubscriptionStatus[] = [
  STATUS_ACTIVE,
  STATUS_PAUSED,
  STATUS_ON_HOLD,
  STATUS_INACTIVE,
];

/** True when this customer already has one subscription row. */
export function hasSubscription(
  subscriptions: readonly Subscription[],
  customerId: string,
): boolean {
  return subscriptions.some((item) => item.customerId === customerId);
}

/** Returns a stored status, or undefined when the text is not one. */
export function subscriptionStatus(value: string): SubscriptionStatus | undefined {
  return STORED_STATUSES.find((status) => status === value);
}
