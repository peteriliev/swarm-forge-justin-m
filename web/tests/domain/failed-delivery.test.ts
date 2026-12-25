import { describe, expect, it } from "vitest";
import { applyDeliveryEvent, isOpenOrder } from "../../app/domain/delivery";
import { failDelivery } from "../../app/domain/failed-delivery";
import type { DeliveryOrder, PaymentToken, Subscription, SubscriptionStatus } from "../../app/domain/types";

const TOKEN: PaymentToken = { brand: "Visa", last4: "4242", expiryMonth: 12, expiryYear: 2028 };

function order(status: DeliveryOrder["status"] = "Dispatched", payment: DeliveryOrder["payment"] = "Paid"): DeliveryOrder {
  return {
    id: "ORD-00000001",
    status,
    payment,
    token: TOKEN,
    snapshot: { lines: [], estimate: { totalPence: 9_900 } },
  } as unknown as DeliveryOrder;
}

function subscription(status: SubscriptionStatus = "Active", cancelPending?: boolean): Subscription {
  return { id: "SUB-00000001", customerId: "cust-amber", status, cancelPending } as Subscription;
}

function harness() {
  const saved = {
    orders: [] as DeliveryOrder[],
    subscriptions: [] as Subscription[],
    outbox: [] as string[],
    refunds: [] as unknown[],
    events: [] as string[],
  };
  const deps = {
    catalogue: { price: () => ({ rspPence: 0, commitmentPence: 0 }) },
    profiles: { save: () => undefined, find: () => undefined },
    deliveries: { save: (item: DeliveryOrder) => saved.orders.push(item) },
    outbox: { append: (name: string) => saved.outbox.push(name), names: () => saved.outbox },
    events: { enqueue: (name: string) => saved.events.push(name), pending: () => saved.events },
    ids: { nextSubscription: () => "SUB-00000002", nextDelivery: () => "ORD-00000002" },
    capture: { refund: (...args: unknown[]) => saved.refunds.push(args) },
    clock: { now: () => new Date("2020-12-25T00:01:00.000Z") },
    subscriptions: { save: (item: Subscription) => saved.subscriptions.push(item), list: () => [] },
  };
  return { deps, saved };
}

describe("failDelivery", () => {
  it("refunds the captured total once, marks the order Undelivered and holds the subscription", () => {
    const { deps, saved } = harness();
    expect(failDelivery(order(), subscription(), deps)).toBe(true);
    expect(saved.refunds).toEqual([["ORD-00000001", 9_900, TOKEN]]);
    expect(saved.orders).toEqual([{ ...order(), status: "Undelivered", payment: "Refunded" }]);
    expect(saved.subscriptions.map((item) => item.status)).toEqual(["OnHold"]);
    expect(saved.outbox).toEqual(["delivery_failed"]);
    expect(saved.events).toEqual([]);
  });

  it("starts the hold timer", () => {
    const { deps, saved } = harness();
    failDelivery(order(), subscription(), deps);
    expect(saved.subscriptions[0]?.holdStarted).toBe("2020-12-25T00:01:00.000Z");
  });

  it("ends a pending cancellation as Inactive without a second cancelled entry", () => {
    const { deps, saved } = harness();
    failDelivery(order(), subscription("Active", true), deps);
    expect(saved.subscriptions).toEqual([{ ...subscription("Active", true), status: "Inactive", cancelPending: false }]);
    expect(saved.outbox).toEqual(["delivery_failed"]);
  });

  it.each([
    ["Scheduled", "Paid"],
    ["Processing", "Paid"],
    ["Delivered", "Paid"],
    ["Cancelled", "Paid"],
    ["Undelivered", "Refunded"],
    ["Dispatched", "Declined"],
  ] as const)("refuses a %s order paid as %s", (status, payment) => {
    const { deps, saved } = harness();
    expect(failDelivery(order(status, payment), subscription(), deps)).toBe(false);
    expect(saved).toEqual({ orders: [], subscriptions: [], outbox: [], refunds: [], events: [] });
  });

  it("refuses a Dispatched order that was never paid", () => {
    const { deps, saved } = harness();
    expect(failDelivery({ ...order(), payment: undefined }, subscription(), deps)).toBe(false);
    expect(saved.refunds).toEqual([]);
  });

  it("refuses a Dispatched order with no price snapshot", () => {
    const { deps, saved } = harness();
    expect(failDelivery({ ...order(), snapshot: undefined }, subscription(), deps)).toBe(false);
    expect(saved.refunds).toEqual([]);
  });

  it("is reached through the failed delivery event", () => {
    const { deps, saved } = harness();
    expect(applyDeliveryEvent("failed", order(), subscription(), deps)).toBe(true);
    expect(saved.refunds).toHaveLength(1);
  });

  it("keeps refusing delivery and dispatch of an Undelivered order", () => {
    const { deps, saved } = harness();
    const undelivered = order("Undelivered", "Refunded");
    expect(applyDeliveryEvent("delivered", undelivered, subscription(), deps)).toBe(false);
    expect(applyDeliveryEvent("dispatch", undelivered, subscription(), deps)).toBe(false);
    expect(saved.orders).toEqual([]);
  });
});

describe("isOpenOrder", () => {
  it.each([
    ["Scheduled", true],
    ["Processing", true],
    ["Dispatched", true],
    ["Delivered", false],
    ["Cancelled", false],
    ["Undelivered", false],
  ] as const)("%s: %s", (status, expected) => {
    expect(isOpenOrder(order(status))).toBe(expected);
  });
});
