import { EVENT_CONFIRMED } from "../domain/market";
import type { Subscription } from "../domain/types";

/** Writes the allow-listed confirmation line. It has no address, phone, or card field. */
export function logConfirmed(subscription: Subscription, event: string = EVENT_CONFIRMED): void {
  const line = {
    customerId: subscription.customerId,
    subscriptionId: subscription.id,
    event,
    status: subscription.status,
  };
  console.log(JSON.stringify(line));
}

/** Writes an error id and nothing else. */
export function logError(errorId: string): void {
  console.log(JSON.stringify({ errorId }));
}
