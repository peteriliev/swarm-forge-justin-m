import { describe, expect, it } from "vitest";
import { changeSchedule, type ScheduleDraft } from "../../app/domain/change-schedule";
import type { ChangeDeps } from "../../app/domain/change-items";
import { listPrice } from "../../app/domain/flavours";
import type { DeliveryOrder, Frequency, Subscription } from "../../app/domain/types";

const NOW = new Date("2020-12-01T00:00:00.000Z");
const LATER = new Date("2020-12-25T00:01:00.000Z");
const TERMS = "Accept the terms to save your changes.";
const FORMAT = "Enter the date as yyyy-mm-dd.";
const TOO_SOON = "Choose a start date at least 7 days from now.";
const DAY = "Choose a day between 1 and 28 of the month.";
const AFTER = "Choose a date after your current delivery.";
const BIWEEKLY = "Every 2 weeks orders must be exactly 2 cartons.";
const AMBER2 = { "heets-amber": 2 };

describe("change the dates", () => {
  it("moves the standard window and a Scheduled open order", () => {
    const run = harness();
    const result = changeSchedule(subscription(), order("Scheduled"), draft({ start: "2021-01-10" }), NOW, run.deps);
    expect(result).toEqual({ ok: true, changes: { frequency: false, dates: true, items: false } });
    const window = {
      start: { year: 2021, month: 1, day: 10 },
      end: { year: 2021, month: 1, day: 13 },
      cutoff: { year: 2021, month: 1, day: 3 },
    };
    expect(run.subscriptions[0]?.standardOrder.window).toEqual(window);
    expect(run.orders[0]?.window).toEqual(window);
    expect(run.orders[0]?.standardWindow).toEqual(window);
    expect(run.outbox).toEqual(["dates_changed"]);
  });

  it("leaves a locked open order alone and records where the next one starts", () => {
    const run = harness();
    const result = changeSchedule(subscription(), order("Processing"), draft({ start: "2021-02-10" }), LATER, run.deps);
    expect(result.ok).toBe(true);
    expect(run.orders).toHaveLength(1);
    expect(run.orders[0]?.status).toBe("Processing");
    expect(run.orders[0]?.window).toEqual(order("Processing").window);
    expect(run.orders[0]?.nextWindow?.start).toEqual({ year: 2021, month: 2, day: 10 });
    expect(run.subscriptions[0]?.standardOrder.window.start.month).toBe(2);
  });

  it("leaves a rescheduled open order's window when the start is unchanged", () => {
    const run = harness();
    const moved = { ...order("Scheduled"), window: { ...order("Scheduled").window, start: { year: 2021, month: 1, day: 5 } } };
    changeSchedule(subscription(), moved, draft({ frequency: "biweekly" }), NOW, run.deps);
    expect(run.orders[0]?.window.start.day).toBe(5);
  });
});

describe("change the frequency", () => {
  it("stores the frequency on the standard order and a Scheduled open order", () => {
    const run = harness();
    const result = changeSchedule(subscription(), order("Scheduled"), draft({ frequency: "biweekly" }), NOW, run.deps);
    expect(result).toEqual({ ok: true, changes: { frequency: true, dates: false, items: false } });
    expect(run.subscriptions[0]?.standardOrder.frequency).toBe("biweekly");
    expect(run.orders[0]?.frequency).toBe("biweekly");
    expect(run.subscriptions[0]?.standardOrder.window).toEqual(subscription().standardOrder.window);
    expect(run.outbox).toEqual(["frequency_changed"]);
  });

  it("keeps a locked open order's own frequency and does not set a next window", () => {
    const run = harness();
    changeSchedule(subscription(), order("Processing"), draft({ frequency: "biweekly" }), LATER, run.deps);
    expect(run.orders).toEqual([]);
    expect(run.subscriptions[0]?.standardOrder.frequency).toBe("biweekly");
  });

  it("refuses 5 cartons every 2 weeks and saves nothing", () => {
    const run = harness();
    const result = changeSchedule(subscription(), order("Scheduled"), draft({ frequency: "biweekly", quantities: { "heets-amber": 5 } }), NOW, run.deps);
    expect(result).toEqual({ ok: false, error: BIWEEKLY });
    expect(run.subscriptions).toEqual([]);
    expect(run.outbox).toEqual([]);
  });
});

describe("change the items with the schedule", () => {
  it("replaces the lines, re-estimates a Scheduled order and records order_changed", () => {
    const run = harness();
    const result = changeSchedule(subscription("biweekly"), order("Scheduled"), draft({ frequency: "monthly", quantities: { "heets-amber": 5 } }), NOW, run.deps);
    expect(result).toEqual({ ok: true, changes: { frequency: true, dates: false, items: true } });
    expect(run.subscriptions[0]?.standardOrder.lines[0]?.quantity).toBe(5);
    expect(run.orders[0]?.lines[0]?.quantity).toBe(5);
    expect(run.orders[0]?.estimate.standardPence).toBe(25_000);
    expect(run.outbox).toEqual(["frequency_changed", "order_changed"]);
  });
});

describe("change nothing", () => {
  it("saves and records nothing when nothing differs", () => {
    const run = harness();
    const result = changeSchedule(subscription(), order("Scheduled"), draft({}), NOW, run.deps);
    expect(result).toEqual({ ok: true, changes: { frequency: false, dates: false, items: false } });
    expect(run.subscriptions).toEqual([]);
    expect(run.orders).toEqual([]);
    expect(run.outbox).toEqual([]);
  });
});

describe("quantities that only differ by zeros", () => {
  it("count as no change", () => {
    const run = harness();
    const result = changeSchedule(subscription(), order("Scheduled"), draft({ quantities: { "heets-amber": 2, "heets-yellow": 0 } }), NOW, run.deps);
    expect(result).toEqual({ ok: true, changes: { frequency: false, dates: false, items: false } });
    expect(run.subscriptions).toEqual([]);
  });

  it("see a new flavour as a change", () => {
    const run = harness();
    const result = changeSchedule(subscription(), order("Scheduled"), draft({ quantities: { "heets-amber": 2, "heets-yellow": 1 } }), NOW, run.deps);
    expect(result.ok && result.changes.items).toBe(true);
  });
});

describe("change schedule refusals", () => {
  it("requires the terms first", () => {
    const run = harness();
    expect(changeSchedule(subscription(), order("Scheduled"), draft({ termsVersion: "", start: "nope" }), NOW, run.deps)).toEqual({ ok: false, error: TERMS });
    expect(changeSchedule(subscription(), order("Scheduled"), draft({ termsVersion: "old" }), NOW, run.deps)).toEqual({ ok: false, error: TERMS });
  });

  it("requires a yyyy-mm-dd start", () => {
    const run = harness();
    expect(changeSchedule(subscription(), order("Scheduled"), draft({ start: "next week" }), NOW, run.deps)).toEqual({ ok: false, error: FORMAT });
  });

  it("checks the quantities before the start", () => {
    const run = harness();
    const result = changeSchedule(subscription(), order("Scheduled"), draft({ quantities: { "heets-amber": 9 }, start: "2020-12-07" }), NOW, run.deps);
    expect(result.ok).toBe(false);
    expect(result.ok === false && result.error).not.toBe(TOO_SOON);
  });

  it("refuses a start whose cut-off is not in the future", () => {
    const run = harness();
    expect(changeSchedule(subscription(), order("Scheduled"), draft({ start: "2020-12-07" }), NOW, run.deps)).toEqual({ ok: false, error: TOO_SOON });
    expect(changeSchedule(subscription(), order("Scheduled"), draft({ start: "2020-12-08" }), NOW, run.deps)).toEqual({ ok: false, error: TOO_SOON });
    expect(changeSchedule(subscription(), order("Scheduled"), draft({ start: "2020-12-09" }), NOW, run.deps).ok).toBe(true);
  });

  it("limits a monthly start to days 1 to 28", () => {
    const run = harness();
    expect(changeSchedule(subscription(), order("Scheduled"), draft({ start: "2021-01-29" }), NOW, run.deps)).toEqual({ ok: false, error: DAY });
    expect(changeSchedule(subscription(), order("Scheduled"), draft({ start: "2021-01-28" }), NOW, run.deps).ok).toBe(true);
  });

  it("allows any day of the month every 2 weeks", () => {
    const run = harness();
    expect(changeSchedule(subscription(), order("Scheduled"), draft({ frequency: "biweekly", start: "2021-01-29" }), NOW, run.deps).ok).toBe(true);
  });

  it("requires a start after a locked open order's window", () => {
    const run = harness();
    expect(changeSchedule(subscription(), order("Processing"), draft({ start: "2021-01-03" }), LATER, run.deps)).toEqual({ ok: false, error: AFTER });
    expect(changeSchedule(subscription(), order("Processing"), draft({ start: "2021-01-04" }), LATER, run.deps)).toEqual({ ok: false, error: AFTER });
    expect(changeSchedule(subscription(), order("Processing"), draft({ start: "2021-01-05" }), LATER, run.deps).ok).toBe(true);
    expect(run.subscriptions).toHaveLength(1);
  });

  it("refuses a subscription that is not Active", () => {
    const run = harness();
    const held = { ...subscription(), status: "OnHold" as const };
    expect(changeSchedule(held, order("Scheduled"), draft({}), NOW, run.deps)).toEqual({ ok: false, error: "This subscription cannot be changed right now." });
  });
});

function draft(overrides: Partial<ScheduleDraft>): ScheduleDraft {
  return {
    frequency: "monthly",
    types: ["HEETS"],
    quantities: AMBER2,
    start: "2021-01-01",
    termsVersion: "cpd-gtc-2020-08",
    ...overrides,
  };
}

function harness() {
  const subscriptions: Subscription[] = [];
  const orders: DeliveryOrder[] = [];
  const outbox: string[] = [];
  const deps: ChangeDeps = {
    catalogue: { price: listPrice },
    stock: { available: () => 100 },
    subscriptions: { save: (item) => subscriptions.push(item), list: () => subscriptions },
    deliveries: { save: (item) => orders.push(item) },
    outbox: { append: (name) => outbox.push(name), names: () => outbox },
  };
  return { deps, subscriptions, orders, outbox };
}

function window() {
  return {
    start: { year: 2021, month: 1, day: 1 },
    end: { year: 2021, month: 1, day: 4 },
    cutoff: { year: 2020, month: 12, day: 25 },
  };
}

function subscription(frequency: Frequency = "monthly"): Subscription {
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

function order(status: DeliveryOrder["status"]): DeliveryOrder {
  const address = { line1: "1 Example Street", line2: "", city: "London", postcode: "SW1A 1AA" };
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
    estimate: { standardPence: 10_000, commitmentPence: 500, subtotalPence: 9_500, taxPence: 400, shippingPence: 0, totalPence: 9_900 },
    shipTo: address,
    phone: "07700900123",
    frequency: "monthly",
    billingAddress: address,
    token: { brand: "Visa", last4: "4242", expiryMonth: 12, expiryYear: 2028 },
  };
}
