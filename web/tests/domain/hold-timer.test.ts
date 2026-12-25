import { describe, expect, it } from "vitest";
import { tickHold } from "../../app/domain/hold-timer";
import type { DeliveryOrder, Subscription, SubscriptionStatus } from "../../app/domain/types";

const STARTED = "2020-12-25T00:01:00.000Z";

function subscription(status: SubscriptionStatus, holdStarted?: string): Subscription {
  return { id: "SUB-00000001", customerId: "cust-amber", status, holdStarted, cancelPending: true } as Subscription;
}

function order(id: string, status: DeliveryOrder["status"]): DeliveryOrder {
  return { id, status } as DeliveryOrder;
}

function run(target: Subscription, at: string, orders: DeliveryOrder[] = []) {
  const saved = { subscriptions: [] as Subscription[], orders: [] as DeliveryOrder[], outbox: [] as string[] };
  const deps = {
    deliveries: { save: (item: DeliveryOrder) => saved.orders.push(item) },
    subscriptions: { save: (item: Subscription) => saved.subscriptions.push(item), list: () => [] },
    outbox: { append: (name: string) => saved.outbox.push(name), names: () => saved.outbox },
  };
  tickHold(target, orders, new Date(at), deps);
  return saved;
}

describe("hold expiry", () => {
  it("stays OnHold on day 89 and expires on day 90 by London calendar days", () => {
    const held = subscription("OnHold", STARTED);
    expect(run(held, "2021-03-24T23:59:00.000Z").subscriptions).toEqual([]);
    const expired = run(held, "2021-03-25T00:00:00.000Z");
    expect(expired.subscriptions).toEqual([
      { ...held, status: "Inactive", holdStarted: undefined, cancelPending: false, endReason: "hold_expired" },
    ]);
    expect(expired.outbox).toEqual(["hold_expired"]);
  });

  it("counts London days across the March clock change", () => {
    const held = subscription("OnHold", "2020-12-29T12:00:00.000Z");
    expect(run(held, "2021-03-28T22:59:00.000Z").subscriptions).toEqual([]);
    expect(run(held, "2021-03-28T23:00:00.000Z").subscriptions).toHaveLength(1);
  });

  it("counts London days across the October clock change", () => {
    const held = subscription("OnHold", "2021-08-15T12:00:00.000Z");
    expect(run(held, "2021-11-12T23:59:00.000Z").subscriptions).toEqual([]);
    expect(run(held, "2021-11-13T00:00:00.000Z").subscriptions).toHaveLength(1);
  });

  it("counts across a year change", () => {
    const held = subscription("OnHold", "2020-10-03T12:00:00.000Z");
    expect(run(held, "2020-12-31T23:59:00.000Z").subscriptions).toEqual([]);
    expect(run(held, "2021-01-01T00:00:00.000Z").subscriptions).toHaveLength(1);
  });

  it("cancels every open order with the hold_expired reason and leaves closed ones", () => {
    const orders = [
      order("A", "Delivered"),
      order("B", "Cancelled"),
      order("C", "Undelivered"),
      order("D", "Scheduled"),
      order("E", "Processing"),
    ];
    const saved = run(subscription("OnHold", STARTED), "2021-03-25T00:00:00.000Z", orders);
    expect(saved.orders).toEqual([
      { id: "D", status: "Cancelled", reason: "hold_expired" },
      { id: "E", status: "Cancelled", reason: "hold_expired" },
    ]);
  });

  it.each(["Active", "Paused", "Inactive"] as const)("never expires a %s subscription", (status) => {
    const saved = run(subscription(status, STARTED), "2021-09-01T00:00:00.000Z", [order("D", "Scheduled")]);
    expect(saved).toEqual({ subscriptions: [], orders: [], outbox: [] });
  });
});

describe("hold stamping", () => {
  it("stamps an OnHold subscription that has no start with the projection instant", () => {
    const held = subscription("OnHold");
    const saved = run(held, "2020-12-01T00:00:00.000Z");
    expect(saved.subscriptions).toEqual([{ ...held, holdStarted: "2020-12-01T00:00:00.000Z" }]);
    expect(saved.outbox).toEqual([]);
  });

  it("does not restamp a hold that has a start", () => {
    expect(run(subscription("OnHold", STARTED), "2020-12-26T00:00:00.000Z").subscriptions).toEqual([]);
  });

  it("does not stamp a subscription that is not OnHold", () => {
    expect(run(subscription("Active"), "2020-12-01T00:00:00.000Z").subscriptions).toEqual([]);
  });
});
