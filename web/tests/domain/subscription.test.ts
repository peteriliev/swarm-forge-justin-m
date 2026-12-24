import { describe, expect, it } from "vitest";
import { hasSubscription, subscriptionStatus } from "../../app/domain/subscription";
import type { Subscription, SubscriptionStatus } from "../../app/domain/types";

const STORED: SubscriptionStatus[] = ["Active", "Paused", "OnHold", "Inactive"];
const REJECTED = ["", "none", "NoStatus", "active", "Paused "];

describe("subscription status", () => {
  it.each(STORED)("accepts %s", (status) => {
    expect(subscriptionStatus(status)).toBe(status);
  });

  it.each(REJECTED)("rejects %s", (status) => {
    expect(subscriptionStatus(status)).toBeUndefined();
  });
});

describe("one subscription row", () => {
  it("matches only the same customer", () => {
    const row = stored("cust-amber", "Paused");
    expect(hasSubscription([row], "cust-amber")).toBe(true);
    expect(hasSubscription([row], "cust-other")).toBe(false);
    expect(hasSubscription([], "cust-amber")).toBe(false);
  });
});

function stored(customerId: string, status: SubscriptionStatus): Subscription {
  return {
    id: "SUB-00000001",
    customerId,
    status,
    termsVersion: "cpd-gtc-2020-08",
    marketingOptIn: false,
    standardOrder: {
      frequency: "monthly",
      lines: [],
      window: {
        start: { year: 2021, month: 1, day: 1 },
        end: { year: 2021, month: 1, day: 4 },
        cutoff: { year: 2020, month: 12, day: 25 },
      },
    },
  };
}
