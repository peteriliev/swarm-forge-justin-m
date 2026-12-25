import { describe, expect, it } from "vitest";
import {
  applyDeliveryEvent,
  confirmDelivery,
  dispatchOrder,
  parseDeliveryEvent,
  type DeliveryDeps,
} from "../../app/domain/delivery";
import { listPrice } from "../../app/domain/flavours";
import type { CustomerProfile, DeliveryOrder, Subscription, UnitPrice } from "../../app/domain/types";

describe("delivery event names", () => {
  it("reads dispatch and delivered only", () => {
    expect(parseDeliveryEvent("dispatch")).toBe("dispatch");
    expect(parseDeliveryEvent("delivered")).toBe("delivered");
    expect(parseDeliveryEvent("failed")).toBe("failed");
    expect(parseDeliveryEvent("Dispatch")).toBeUndefined();
    expect(parseDeliveryEvent("")).toBeUndefined();
  });
});

describe("dispatch", () => {
  it("dispatches a paid processing order and keeps its snapshot", () => {
    const sent = dispatchOrder(order("Processing", "Paid"));
    expect(sent?.status).toBe("Dispatched");
    expect(sent?.payment).toBe("Paid");
    expect(sent?.snapshot).toBeDefined();
  });

  it.each([
    ["Scheduled", undefined],
    ["Processing", undefined],
    ["Processing", "Declined"],
    ["Dispatched", "Paid"],
    ["Delivered", "Paid"],
  ] as const)("refuses a %s order with payment %s", (status, payment) => {
    expect(dispatchOrder(order(status, payment))).toBeUndefined();
  });
});

describe("confirm delivery", () => {
  it("delivers a dispatched order and keeps payment and snapshot", () => {
    const delivered = confirmDelivery(order("Dispatched", "Paid"));
    expect(delivered?.status).toBe("Delivered");
    expect(delivered?.payment).toBe("Paid");
    expect(delivered?.snapshot?.estimate.totalPence).toBe(9_900);
  });

  it.each(["Scheduled", "Processing", "Delivered"] as const)("refuses a %s order", (status) => {
    expect(confirmDelivery(order(status, "Paid"))).toBeUndefined();
  });
});

describe("apply a delivery event", () => {
  it("dispatches: saves the order, records one event and the outbox message", () => {
    const run = harness();
    expect(applyDeliveryEvent("dispatch", order("Processing", "Paid"), subscription(), run.deps)).toBe(true);
    expect(run.saved.map((item) => item.status)).toEqual(["Dispatched"]);
    expect(run.events).toEqual(["dispatch"]);
    expect(run.outbox).toEqual(["dispatched"]);
  });

  it("refuses without saving or recording anything", () => {
    const run = harness();
    expect(applyDeliveryEvent("dispatch", order("Scheduled"), subscription(), run.deps)).toBe(false);
    expect(applyDeliveryEvent("delivered", order("Processing", "Paid"), subscription(), run.deps)).toBe(false);
    expect(run.saved).toEqual([]);
    expect(run.events).toEqual([]);
    expect(run.outbox).toEqual([]);
  });

  it("delivers: saves the delivered order and one next monthly Scheduled order", () => {
    const run = harness();
    const ok = applyDeliveryEvent("delivered", order("Dispatched", "Paid"), subscription(), run.deps);
    expect(ok).toBe(true);
    expect(run.saved.map((item) => item.status)).toEqual(["Delivered", "Scheduled"]);
    const next = run.saved[1];
    expect(next?.id).toBe("ORD-00000002");
    expect(next?.window).toEqual({
      start: { year: 2021, month: 2, day: 1 },
      end: { year: 2021, month: 2, day: 4 },
      cutoff: { year: 2021, month: 1, day: 25 },
    });
    expect(next?.payment).toBeUndefined();
    expect(next?.snapshot).toBeUndefined();
    expect(run.events).toEqual([]);
    expect(run.outbox).toEqual([]);
  });

  it("derives the next window from the standard window, not a rescheduled one", () => {
    const run = harness();
    const moved = { ...order("Dispatched", "Paid"), window: { ...window(), start: { year: 2021, month: 1, day: 8 } } };
    applyDeliveryEvent("delivered", moved, subscription(), run.deps);
    expect(run.saved[1]?.window.start).toEqual({ year: 2021, month: 2, day: 1 });
    expect(run.saved[1]?.standardWindow).toEqual(run.saved[1]?.window);
  });

  it("starts the next order at the window the customer chose after the cut-off", () => {
    const run = harness();
    const chosen = { start: { year: 2021, month: 2, day: 10 }, end: { year: 2021, month: 2, day: 13 }, cutoff: { year: 2021, month: 2, day: 3 } };
    const locked = { ...order("Dispatched", "Paid"), nextWindow: chosen };
    applyDeliveryEvent("delivered", locked, subscription("biweekly"), run.deps);
    expect(run.saved[1]?.window).toEqual(chosen);
    expect(run.saved[1]?.standardWindow).toEqual(chosen);
  });

  it("gives the next order the subscription's current frequency", () => {
    const run = harness();
    applyDeliveryEvent("delivered", order("Dispatched", "Paid"), subscription("biweekly"), run.deps);
    expect(run.saved[1]?.frequency).toBe("biweekly");
  });

  it("schedules the next bi-weekly order fourteen days later", () => {
    const run = harness();
    const every = subscription("biweekly");
    applyDeliveryEvent("delivered", order("Dispatched", "Paid"), every, run.deps);
    expect(run.saved[1]?.window.start).toEqual({ year: 2021, month: 1, day: 15 });
    expect(run.saved[1]?.window.cutoff).toEqual({ year: 2021, month: 1, day: 8 });
  });

  it("estimates the next order from the current catalogue and copies the profile", () => {
    const cheaper = (sku: string): UnitPrice => ({ ...listPrice(sku), commitmentPence: 4_500 });
    const run = harness(cheaper);
    applyDeliveryEvent("delivered", order("Dispatched", "Paid"), subscription(), run.deps);
    const next = run.saved[1];
    expect(next?.estimate.totalPence).toBe(9_400);
    expect(next?.lines.map((line) => line.sku)).toEqual(["heets-amber", "iqos-cleaning-sticks"]);
    expect(next?.lines[0]?.unitPence).toBe(4_500);
    expect(next?.shipTo.line1).toBe("2 Moved Road");
    expect(next?.billingAddress.city).toBe("Leeds");
    expect(next?.phone).toBe("07700900999");
    expect(next?.token).toEqual({ brand: "Visa", last4: "1111", expiryMonth: 11, expiryYear: 2030 });
    expect(next?.customerId).toBe("cust-amber");
    expect(next?.subscriptionId).toBe("SUB-00000001");
  });

  it("marks the order Delivered but creates no next order while Paused", () => {
    const run = harness();
    const paused = { ...subscription(), status: "Paused" as const };
    expect(applyDeliveryEvent("delivered", order("Dispatched", "Paid"), paused, run.deps)).toBe(true);
    expect(run.saved.map((item) => item.status)).toEqual(["Delivered"]);
  });

  it("makes the subscription Inactive and creates no next order when a cancellation is pending", () => {
    const run = harness();
    const pending = { ...subscription(), cancelPending: true };
    expect(applyDeliveryEvent("delivered", order("Dispatched", "Paid"), pending, run.deps)).toBe(true);
    expect(run.saved.map((item) => item.status)).toEqual(["Delivered"]);
    expect(run.subscriptions).toEqual([{ ...subscription(), status: "Inactive", cancelPending: false }]);
  });

  it("leaves the subscription alone when no cancellation is pending", () => {
    const run = harness();
    applyDeliveryEvent("delivered", order("Dispatched", "Paid"), subscription(), run.deps);
    expect(run.subscriptions).toEqual([]);
  });

  it("refuses to deliver when the customer has no profile", () => {
    const run = harness(listPrice, false);
    expect(applyDeliveryEvent("delivered", order("Dispatched", "Paid"), subscription(), run.deps)).toBe(false);
    expect(run.saved).toEqual([]);
  });
});

function harness(price: (sku: string) => UnitPrice = listPrice, hasProfile = true) {
  const saved: DeliveryOrder[] = [];
  const events: string[] = [];
  const outbox: string[] = [];
  const subscriptions: Subscription[] = [];
  const deps: DeliveryDeps = {
    catalogue: { price },
    profiles: { save: () => undefined, find: () => (hasProfile ? profile() : undefined) },
    deliveries: { save: (item) => saved.push(item) },
    outbox: { append: (name) => outbox.push(name), names: () => outbox },
    events: { enqueue: (name) => events.push(name), pending: () => events },
    ids: { nextSubscription: () => "SUB-00000002", nextDelivery: () => "ORD-00000002" },
    capture: { refund: () => undefined },
    clock: { now: () => new Date("2020-12-25T00:01:00.000Z") },
    subscriptions: { save: (item) => subscriptions.push(item), list: () => [] },
  };
  return { deps, saved, events, outbox, subscriptions };
}

function profile(): CustomerProfile {
  const address = { line1: "2 Moved Road", line2: "", city: "Leeds", postcode: "LS1 1AA" };
  return {
    customerId: "cust-amber",
    fullName: "Anne-Marie O'Neil",
    phone: "07700900999",
    shipTo: address,
    billingAddress: address,
    token: { brand: "Visa", last4: "1111", expiryMonth: 11, expiryYear: 2030 },
  };
}

function subscription(frequency: "monthly" | "biweekly" = "monthly"): Subscription {
  return {
    id: "SUB-00000001",
    customerId: "cust-amber",
    status: "Active",
    termsVersion: "cpd-gtc-2020-08",
    marketingOptIn: false,
    standardOrder: {
      frequency,
      lines: [
        { sku: "heets-amber", quantity: 2, unitPence: 4_750 },
        { sku: "iqos-cleaning-sticks", quantity: 1, unitPence: 0 },
      ],
      window: window(),
    },
  };
}

function window() {
  return {
    start: { year: 2021, month: 1, day: 1 },
    end: { year: 2021, month: 1, day: 4 },
    cutoff: { year: 2020, month: 12, day: 25 },
  };
}

function order(
  status: DeliveryOrder["status"],
  payment?: DeliveryOrder["payment"],
): DeliveryOrder {
  const address = { line1: "1 Example Street", line2: "", city: "London", postcode: "SW1A 1AA" };
  const estimate = {
    standardPence: 10_000,
    commitmentPence: 500,
    subtotalPence: 9_500,
    taxPence: 400,
    shippingPence: 0,
    totalPence: 9_900,
  };
  return {
    id: "ORD-00000001",
    subscriptionId: "SUB-00000001",
    customerId: "cust-amber",
    status,
    lines: [
      { sku: "heets-amber", quantity: 2, unitPence: 4_750 },
      { sku: "iqos-cleaning-sticks", quantity: 1, unitPence: 0 },
    ],
    window: window(),
    standardWindow: window(),
    estimate,
    shipTo: address,
    phone: "07700900123",
    frequency: "monthly",
    billingAddress: address,
    token: { brand: "Visa", last4: "4242", expiryMonth: 12, expiryYear: 2028 },
    payment,
    snapshot: payment ? { lines: [], estimate } : undefined,
  };
}
