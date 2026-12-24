import { describe, expect, it } from "vitest";
import { cancelSubscription, cancellable, changeable } from "../../app/domain/cancel";
import type { DeliveryOrder, Subscription, SubscriptionStatus } from "../../app/domain/types";

const NOT_EDITABLE = "This subscription cannot be changed right now.";

function subscription(status: SubscriptionStatus, cancelPending?: boolean): Subscription {
  return {
    id: "SUB-00000001",
    customerId: "cust-amber",
    status,
    cancelPending,
    termsVersion: "cpd-gtc-2020-08",
    marketingOptIn: false,
  } as Subscription;
}

function order(status: DeliveryOrder["status"]): DeliveryOrder {
  return { id: "ORD-00000001", status } as DeliveryOrder;
}

function harness() {
  const saved = { subscriptions: [] as Subscription[], orders: [] as DeliveryOrder[], outbox: [] as string[] };
  const deps = {
    deliveries: { save: (item: DeliveryOrder) => saved.orders.push(item) },
    outbox: { append: (name: string) => saved.outbox.push(name), names: () => saved.outbox },
    subscriptions: { save: (item: Subscription) => saved.subscriptions.push(item), list: () => [] },
  };
  return { deps, saved };
}

describe("cancelSubscription", () => {
  it.each(["Active", "Paused"] as const)("cancels a Scheduled order and ends a %s subscription", (status) => {
    const { deps, saved } = harness();
    expect(cancelSubscription(subscription(status), order("Scheduled"), deps)).toEqual({ ok: true });
    expect(saved.orders).toEqual([{ ...order("Scheduled"), status: "Cancelled", reason: "cancel" }]);
    expect(saved.subscriptions).toEqual([{ ...subscription(status), status: "Inactive", cancelPending: false }]);
    expect(saved.outbox).toEqual(["cancelled"]);
  });

  it("ends the subscription when there is no open order and leaves earlier orders alone", () => {
    const { deps, saved } = harness();
    expect(cancelSubscription(subscription("Paused"), undefined, deps)).toEqual({ ok: true });
    expect(saved.orders).toEqual([]);
    expect(saved.subscriptions.map((item) => item.status)).toEqual(["Inactive"]);
    expect(saved.outbox).toEqual(["cancelled"]);
  });

  it.each(["Processing", "Dispatched"] as const)("lets a %s order finish and marks the cancellation pending", (status) => {
    const { deps, saved } = harness();
    expect(cancelSubscription(subscription("Active"), order(status), deps)).toEqual({ ok: true });
    expect(saved.orders).toEqual([]);
    expect(saved.subscriptions).toEqual([{ ...subscription("Active"), cancelPending: true }]);
    expect(saved.outbox).toEqual(["cancelled"]);
  });

  it.each([
    ["OnHold", subscription("OnHold")],
    ["Inactive", subscription("Inactive")],
    ["already pending", subscription("Active", true)],
  ])("is refused when %s", (_name, target) => {
    const { deps, saved } = harness();
    expect(cancelSubscription(target, order("Scheduled"), deps)).toEqual({ ok: false, error: NOT_EDITABLE });
    expect(saved).toEqual({ subscriptions: [], orders: [], outbox: [] });
  });
});

describe("what may be offered", () => {
  it.each([
    ["Active", subscription("Active"), true, true],
    ["Paused", subscription("Paused"), false, true],
    ["OnHold", subscription("OnHold"), false, false],
    ["Inactive", subscription("Inactive"), false, false],
    ["Active with a pending cancellation", subscription("Active", true), false, false],
    ["Paused with a pending cancellation", subscription("Paused", true), false, false],
  ])("%s: change %s, cancel %s", (_name, target, change, cancel) => {
    expect(changeable(target)).toBe(change);
    expect(cancellable(target)).toBe(cancel);
  });
});
