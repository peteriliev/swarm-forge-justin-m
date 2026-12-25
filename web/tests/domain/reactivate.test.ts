import { describe, expect, it } from "vitest";
import { listPrice } from "../../app/domain/flavours";
import type { PlaceOrderCommand } from "../../app/domain/place-order";
import { reactivatable, reactivateSubscription } from "../../app/domain/reactivate";
import type {
  CustomerProfile,
  DeliveryOrder,
  DeliveryWindow,
  Subscription,
  SubscriptionStatus,
} from "../../app/domain/types";

const NOT_EDITABLE = "This subscription cannot be changed right now.";
const TERMS = "Accept the terms to place the order.";
const ADDRESS = { line1: "2 New Road", line2: "", city: "Leeds", postcode: "LS1 4AP" };
const WINDOW: DeliveryWindow = {
  start: { year: 2021, month: 1, day: 1 },
  end: { year: 2021, month: 1, day: 4 },
  cutoff: { year: 2020, month: 12, day: 25 },
};
const OLD_WINDOW: DeliveryWindow = { ...WINDOW, start: { year: 2020, month: 11, day: 1 } };

function existing(status: SubscriptionStatus): Subscription {
  return {
    id: "SUB-00000001",
    customerId: "cust-amber",
    status,
    cancelPending: true,
    holdStarted: "2020-12-01T00:00:00.000Z",
    endReason: "hold_expired",
    termsVersion: "old-terms",
    marketingOptIn: false,
    standardOrder: { frequency: "monthly", lines: [], window: OLD_WINDOW },
  };
}

function order(id: string, status: DeliveryOrder["status"], reason?: DeliveryOrder["reason"]): DeliveryOrder {
  return { id, status, reason } as DeliveryOrder;
}

function command(change: Partial<PlaceOrderCommand> = {}): PlaceOrderCommand {
  return {
    customerId: "cust-amber",
    fullName: "Amber Buyer",
    phone: "07700900123",
    address: ADDRESS,
    token: { method: "PayPal" },
    window: WINDOW,
    quantities: { "heets-amber": 1, "heets-yellow": 3 },
    frequency: "monthly",
    termsVersion: "cpd-gtc-2020-08",
    marketingOptIn: true,
    ...change,
  };
}

function harness() {
  const saved = {
    subscriptions: [] as Subscription[],
    orders: [] as DeliveryOrder[],
    profiles: [] as CustomerProfile[],
    outbox: [] as string[],
    captures: 0,
  };
  const deps = {
    clock: { now: () => new Date("2020-12-01T00:00:00.000Z") },
    project: () => undefined,
    catalogue: { price: listPrice },
    profiles: { save: (item: CustomerProfile) => saved.profiles.push(item), find: () => undefined },
    subscriptions: { save: (item: Subscription) => saved.subscriptions.push(item), list: () => [] },
    deliveries: { save: (item: DeliveryOrder) => saved.orders.push(item) },
    outbox: { append: (name: string) => saved.outbox.push(name), names: () => saved.outbox },
    capture: {
      count: () => saved.captures,
      refund: () => undefined,
      take: () => {
        saved.captures += 1;
        return { approved: true };
      },
    },
    ids: { nextSubscription: () => "SUB-00000002", nextDelivery: () => "ORD-00000009" },
  };
  return { deps, saved };
}

describe("reactivatable", () => {
  it.each([
    ["Inactive", true],
    ["OnHold", true],
    ["Active", false],
    ["Paused", false],
  ] as const)("%s: %s", (status, expected) => {
    expect(reactivatable(existing(status))).toBe(expected);
  });
});

describe("reactivateSubscription", () => {
  it("activates the same subscription with the new standard order and a new Scheduled order", () => {
    const { deps, saved } = harness();
    const result = reactivateSubscription(existing("Inactive"), [], command(), deps);
    expect(result.ok).toBe(true);
    const stored = saved.subscriptions[0];
    expect(stored?.id).toBe("SUB-00000001");
    expect(stored?.status).toBe("Active");
    expect(stored?.cancelPending).toBeUndefined();
    expect(stored?.holdStarted).toBeUndefined();
    expect(stored?.endReason).toBeUndefined();
    expect(stored?.termsVersion).toBe("cpd-gtc-2020-08");
    expect(stored?.marketingOptIn).toBe(true);
    expect(stored?.standardOrder.window).toEqual(WINDOW);
    expect(stored?.standardOrder.lines.map((line) => line.sku)).toEqual([
      "heets-amber",
      "heets-yellow",
      "iqos-cleaning-sticks",
    ]);
    expect(saved.orders).toHaveLength(1);
    expect(saved.orders[0]).toMatchObject({ id: "ORD-00000009", subscriptionId: "SUB-00000001", status: "Scheduled" });
    expect(saved.orders[0]?.shipTo).toEqual(ADDRESS);
    expect(saved.profiles[0]?.token).toEqual({ method: "PayPal" });
    expect(saved.outbox).toEqual(["reactivated"]);
    expect(saved.captures).toBe(0);
  });

  it("cancels every open order with the reactivate reason and keeps history", () => {
    const { deps, saved } = harness();
    const orders = [
      order("A", "Delivered"),
      order("B", "Cancelled", "pause"),
      order("C", "Processing"),
      order("D", "Scheduled"),
      order("E", "Dispatched"),
      order("F", "Undelivered"),
    ];
    reactivateSubscription(existing("OnHold"), orders, command(), deps);
    expect(saved.orders).toHaveLength(4);
    expect(saved.orders.slice(0, 3).map((item) => [item.id, item.status, item.reason])).toEqual([
      ["C", "Cancelled", "reactivate"],
      ["D", "Cancelled", "reactivate"],
      ["E", "Cancelled", "reactivate"],
    ]);
  });

  it.each(["Active", "Paused"] as const)("is refused while %s", (status) => {
    const { deps, saved } = harness();
    expect(reactivateSubscription(existing(status), [], command(), deps)).toEqual({ ok: false, error: NOT_EDITABLE });
    expect(saved.subscriptions).toEqual([]);
    expect(saved.outbox).toEqual([]);
  });

  it("refuses without the terms and changes nothing", () => {
    const { deps, saved } = harness();
    const open = [order("D", "Scheduled")];
    expect(reactivateSubscription(existing("Inactive"), open, command({ termsVersion: "" }), deps)).toEqual({
      ok: false,
      error: TERMS,
    });
    expect(saved).toEqual({ subscriptions: [], orders: [], profiles: [], outbox: [], captures: 0 });
  });

  it("refuses bad details before the terms", () => {
    const { deps } = harness();
    const result = reactivateSubscription(existing("Inactive"), [], command({ fullName: "", termsVersion: "" }), deps);
    expect(result).toEqual({ ok: false, error: "Enter your full name." });
  });
});
