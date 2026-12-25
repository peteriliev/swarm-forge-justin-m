import { describe, expect, it } from "vitest";
import { listPrice } from "../../app/domain/flavours";
import { pauseSubscription, resumeSubscription, resumeWindow } from "../../app/domain/pause";
import type {
  CustomerProfile,
  DeliveryOrder,
  DeliveryWindow,
  Frequency,
  Subscription,
  SubscriptionStatus,
} from "../../app/domain/types";

const NOT_EDITABLE = "This subscription cannot be changed right now.";
const JAN = window(2021, 1, 1);

function window(year: number, month: number, day: number): DeliveryWindow {
  const cutoffDay = new Date(Date.UTC(year, month - 1, day - 7));
  return {
    start: { year, month, day },
    end: { year, month, day: day + 3 },
    cutoff: { year: cutoffDay.getUTCFullYear(), month: cutoffDay.getUTCMonth() + 1, day: cutoffDay.getUTCDate() },
  };
}

function subscription(status: SubscriptionStatus, frequency: Frequency = "monthly"): Subscription {
  return {
    id: "SUB-00000001",
    customerId: "cust-amber",
    status,
    termsVersion: "cpd-gtc-2020-08",
    marketingOptIn: false,
    standardOrder: {
      frequency,
      lines: [{ sku: "heets-amber", quantity: 2, unitPence: 4_750 }],
      window: JAN,
    },
  };
}

function order(status: DeliveryOrder["status"]): DeliveryOrder {
  return { id: "ORD-00000001", status, window: JAN, standardWindow: JAN } as DeliveryOrder;
}

function harness() {
  const saved = { subscriptions: [] as Subscription[], orders: [] as DeliveryOrder[], outbox: [] as string[] };
  const address = { line1: "1 Example Street", line2: "", city: "London", postcode: "SW1A 1AA" };
  const profile = {
    customerId: "cust-amber",
    fullName: "Amber",
    phone: "07700900123",
    shipTo: address,
    billingAddress: address,
    token: { method: "PayPal" },
  } as CustomerProfile;
  const deps = {
    catalogue: { price: listPrice },
    profiles: { save: () => undefined, find: () => profile },
    deliveries: { save: (item: DeliveryOrder) => saved.orders.push(item) },
    outbox: { append: (name: string) => saved.outbox.push(name), names: () => saved.outbox },
    events: { enqueue: () => undefined, pending: () => [] },
    ids: { nextSubscription: () => "SUB-00000002", nextDelivery: () => "ORD-00000002" },
    capture: { refund: () => undefined },
    clock: { now: () => new Date("2020-12-25T00:01:00.000Z") },
    subscriptions: { save: (item: Subscription) => saved.subscriptions.push(item), list: () => [] },
  };
  return { deps, saved };
}

describe("pauseSubscription", () => {
  it("cancels a Scheduled order with the pause reason and pauses the subscription", () => {
    const { deps, saved } = harness();
    expect(pauseSubscription(subscription("Active"), order("Scheduled"), deps)).toEqual({ ok: true });
    expect(saved.orders).toEqual([{ ...order("Scheduled"), status: "Cancelled", reason: "pause" }]);
    expect(saved.subscriptions.map((item) => item.status)).toEqual(["Paused"]);
    expect(saved.outbox).toEqual(["paused"]);
  });

  it.each(["Processing", "Dispatched"] as const)("leaves a %s order alone", (status) => {
    const { deps, saved } = harness();
    pauseSubscription(subscription("Active"), order(status), deps);
    expect(saved.orders).toEqual([]);
    expect(saved.subscriptions).toHaveLength(1);
  });

  it("pauses when there is no open order", () => {
    const { deps, saved } = harness();
    expect(pauseSubscription(subscription("Active"), undefined, deps)).toEqual({ ok: true });
    expect(saved.outbox).toEqual(["paused"]);
  });

  it.each(["Paused", "OnHold", "Inactive"] as const)("is refused while %s", (status) => {
    const { deps, saved } = harness();
    expect(pauseSubscription(subscription(status), order("Scheduled"), deps)).toEqual({
      ok: false,
      error: NOT_EDITABLE,
    });
    expect(saved).toEqual({ subscriptions: [], orders: [], outbox: [] });
  });
});

describe("resumeSubscription", () => {
  const NOW = new Date("2021-03-10T00:00:00.000Z");

  it("activates and schedules the next standard window when no order is open", () => {
    const { deps, saved } = harness();
    expect(resumeSubscription(subscription("Paused"), undefined, NOW, deps)).toEqual({ ok: true });
    expect(saved.subscriptions.map((item) => item.status)).toEqual(["Active"]);
    expect(saved.orders).toHaveLength(1);
    expect(saved.orders[0]?.status).toBe("Scheduled");
    expect(saved.orders[0]?.window.start).toEqual({ year: 2021, month: 4, day: 1 });
    expect(saved.outbox).toEqual(["resumed"]);
  });

  it.each(["Processing", "Dispatched", "Scheduled"] as const)("creates nothing while a %s order is open", (status) => {
    const { deps, saved } = harness();
    resumeSubscription(subscription("Paused"), order(status), NOW, deps);
    expect(saved.orders).toEqual([]);
    expect(saved.subscriptions.map((item) => item.status)).toEqual(["Active"]);
    expect(saved.outbox).toEqual(["resumed"]);
  });

  it.each(["Active", "OnHold", "Inactive"] as const)("is refused while %s", (status) => {
    const { deps, saved } = harness();
    expect(resumeSubscription(subscription(status), undefined, NOW, deps)).toEqual({ ok: false, error: NOT_EDITABLE });
    expect(saved).toEqual({ subscriptions: [], orders: [], outbox: [] });
  });

  it("is refused while a cancellation is pending", () => {
    const { deps, saved } = harness();
    const pending = { ...subscription("Paused"), cancelPending: true };
    expect(resumeSubscription(pending, order("Processing"), NOW, deps)).toEqual({ ok: false, error: NOT_EDITABLE });
    expect(saved).toEqual({ subscriptions: [], orders: [], outbox: [] });
  });

  it("makes no order when the profile is missing", () => {
    const { deps, saved } = harness();
    const none = { ...deps, profiles: { save: () => undefined, find: () => undefined } };
    expect(resumeSubscription(subscription("Paused"), undefined, NOW, none).ok).toBe(false);
    expect(saved).toEqual({ subscriptions: [], orders: [], outbox: [] });
  });
});

describe("resumeWindow", () => {
  const at = (iso: string) => new Date(iso);

  it("keeps a window whose cut-off is one minute away", () => {
    expect(resumeWindow(JAN, "monthly", at("2020-12-24T23:59:00.000Z")).start).toEqual(JAN.start);
  });

  it("steps past a window whose cut-off is exactly now", () => {
    expect(resumeWindow(JAN, "monthly", at("2020-12-25T00:00:00.000Z")).start).toEqual({ year: 2021, month: 2, day: 1 });
  });

  it("steps monthly across a year change", () => {
    expect(resumeWindow(JAN, "monthly", at("2021-12-20T00:00:00.000Z")).start).toEqual({ year: 2022, month: 1, day: 1 });
  });

  it("steps month by month to the first open cut-off", () => {
    expect(resumeWindow(JAN, "monthly", at("2021-03-25T00:00:00.000Z")).start).toEqual({ year: 2021, month: 5, day: 1 });
  });

  it("steps fourteen days at a time when bi-weekly", () => {
    expect(resumeWindow(JAN, "biweekly", at("2021-01-20T00:00:00.000Z")).start).toEqual({ year: 2021, month: 1, day: 29 });
  });
});
