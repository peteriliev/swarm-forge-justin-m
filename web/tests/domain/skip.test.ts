import { describe, expect, it } from "vitest";
import type { DeliveryDeps } from "../../app/domain/delivery";
import { listPrice } from "../../app/domain/flavours";
import { applySkip, skipOptions } from "../../app/domain/skip";
import type {
  CustomerProfile,
  DeliveryOrder,
  DeliveryWindow,
  Frequency,
  Subscription,
} from "../../app/domain/types";

const MAX_SKIP =
  "You've delayed delivery for the maximum of 90 days. Your service needs to resume for a minimum of one delivery before you can skip or reschedule again.";
const LOCKED = "This order is being processed and cannot be changed.";
const JAN_BASE = { year: 2021, month: 1, day: 1 };

describe("monthly skip choices", () => {
  it("offers 1 and 2 months with their resume starts", () => {
    const options = skipOptions(order("Scheduled", 1, 1), "monthly", JAN_BASE);
    expect(options.choices).toEqual([
      { length: "1 month", start: { year: 2021, month: 2, day: 1 } },
      { length: "2 months", start: { year: 2021, month: 3, day: 1 } },
    ]);
    expect(options.hidden).toBe(false);
  });

  it("allows a resume exactly 90 days after the base and hides the one beyond", () => {
    const march = order("Scheduled", 3, 1);
    const options = skipOptions(march, "monthly", JAN_BASE);
    expect(options.choices.map((choice) => choice.length)).toEqual(["1 month"]);
    expect(options.hidden).toBe(true);
  });

  it("leaves no choice when every resume is past 90 days", () => {
    const options = skipOptions(order("Scheduled", 4, 1), "monthly", JAN_BASE);
    expect(options.choices).toEqual([]);
    expect(options.hidden).toBe(true);
  });

  it("works from the standard window, not a rescheduled one", () => {
    const moved = { ...order("Scheduled", 1, 1), window: window(2021, 1, 8) };
    expect(skipOptions(moved, "monthly", JAN_BASE).choices[0]?.start.day).toBe(1);
  });

  it("rolls over the year", () => {
    const december = order("Scheduled", 12, 1, 2021);
    const options = skipOptions(december, "monthly", { year: 2021, month: 12, day: 1 });
    expect(options.choices[1]?.start).toEqual({ year: 2022, month: 2, day: 1 });
  });
});

describe("bi-weekly skip choices", () => {
  it("offers 2, 4, 6 and 8 weeks", () => {
    const options = skipOptions(order("Scheduled", 1, 1), "biweekly", JAN_BASE);
    expect(options.choices.map((choice) => choice.length)).toEqual([
      "2 weeks",
      "4 weeks",
      "6 weeks",
      "8 weeks",
    ]);
    expect(options.choices.map((choice) => choice.start)).toEqual([
      { year: 2021, month: 1, day: 15 },
      { year: 2021, month: 1, day: 29 },
      { year: 2021, month: 2, day: 12 },
      { year: 2021, month: 2, day: 26 },
    ]);
  });

  it("hides the weeks that would pass 90 days", () => {
    const march = order("Scheduled", 3, 12);
    const options = skipOptions(march, "biweekly", JAN_BASE);
    expect(options.choices.map((choice) => choice.length)).toEqual(["2 weeks"]);
    expect(options.hidden).toBe(true);
  });
});

describe("apply a skip", () => {
  it("cancels the open order and schedules one at the resume window", () => {
    const run = harness();
    const result = applySkip(order("Scheduled", 1, 1), subscription("monthly"), [], "1 month", run.deps);
    expect(result.ok).toBe(true);
    expect(run.saved.map((item) => item.status)).toEqual(["Cancelled", "Scheduled"]);
    expect(run.saved[0]?.reason).toBe("skip");
    expect(run.saved[1]?.window).toEqual({
      start: { year: 2021, month: 2, day: 1 },
      end: { year: 2021, month: 2, day: 4 },
      cutoff: { year: 2021, month: 1, day: 25 },
    });
    expect(run.saved[1]?.standardWindow).toEqual(run.saved[1]?.window);
    expect(run.saved[1]?.id).toBe("ORD-00000002");
    expect(run.outbox).toEqual(["skip_confirmed"]);
    expect(run.events).toEqual([]);
  });

  it("copies the profile and estimates from the current catalogue", () => {
    const run = harness();
    applySkip(order("Scheduled", 1, 1), subscription("monthly"), [], "2 months", run.deps);
    expect(run.saved[1]?.shipTo.city).toBe("Leeds");
    expect(run.saved[1]?.token).toEqual({ brand: "Visa", last4: "1111", expiryMonth: 11, expiryYear: 2030 });
    expect(run.saved[1]?.estimate.totalPence).toBe(9_900);
    expect(run.saved[1]?.window.start.month).toBe(3);
  });

  it("measures the gap from the last delivered order", () => {
    const run = harness();
    const delivered = order("Delivered", 1, 1);
    const open = order("Scheduled", 3, 1);
    const refused = applySkip(open, subscription("monthly"), [delivered, open], "2 months", run.deps);
    expect(refused).toEqual({ ok: false, error: MAX_SKIP });
    const allowed = applySkip(open, subscription("monthly"), [delivered, open], "1 month", run.deps);
    expect(allowed.ok).toBe(true);
  });

  it("refuses an unknown length without saving anything", () => {
    const run = harness();
    expect(applySkip(order("Scheduled", 1, 1), subscription("monthly"), [], "3 months", run.deps)).toEqual({
      ok: false,
      error: MAX_SKIP,
    });
    expect(run.saved).toEqual([]);
    expect(run.outbox).toEqual([]);
  });

  it.each(["Processing", "Dispatched", "Delivered", "Cancelled"] as const)(
    "refuses a %s order as locked",
    (status) => {
      const run = harness();
      const result = applySkip(order(status, 1, 1), subscription("monthly"), [], "1 month", run.deps);
      expect(result).toEqual({ ok: false, error: LOCKED });
      expect(run.saved).toEqual([]);
    },
  );

  it("refuses when the customer has no profile", () => {
    const run = harness(false);
    expect(applySkip(order("Scheduled", 1, 1), subscription("monthly"), [], "1 month", run.deps).ok).toBe(false);
    expect(run.saved).toEqual([]);
  });

  it("skips weeks for a bi-weekly order", () => {
    const run = harness();
    applySkip(order("Scheduled", 1, 1), subscription("biweekly"), [], "8 weeks", run.deps);
    expect(run.saved[1]?.window.start).toEqual({ year: 2021, month: 2, day: 26 });
    expect(run.saved[1]?.window.cutoff).toEqual({ year: 2021, month: 2, day: 19 });
  });
});

function harness(hasProfile = true) {
  const saved: DeliveryOrder[] = [];
  const events: string[] = [];
  const outbox: string[] = [];
  const deps: DeliveryDeps = {
    catalogue: { price: listPrice },
    profiles: { save: () => undefined, find: () => (hasProfile ? profile() : undefined) },
    deliveries: { save: (item) => saved.push(item) },
    outbox: { append: (name) => outbox.push(name), names: () => outbox },
    events: { enqueue: (name) => events.push(name), pending: () => events },
    ids: { nextSubscription: () => "SUB-00000002", nextDelivery: () => "ORD-00000002" },
    capture: { refund: () => undefined },
    clock: { now: () => new Date("2020-12-25T00:01:00.000Z") },
    subscriptions: { save: () => undefined, list: () => [] },
  };
  return { deps, saved, events, outbox };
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

function subscription(frequency: Frequency): Subscription {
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
      window: window(2021, 1, 1),
    },
  };
}

function window(year: number, month: number, day: number): DeliveryWindow {
  return {
    start: { year, month, day },
    end: { year, month, day: day + 3 },
    cutoff: { year, month, day: day - 7 },
  };
}

function order(
  status: DeliveryOrder["status"],
  month: number,
  day: number,
  year = 2021,
): DeliveryOrder {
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
    window: window(year, month, day),
    standardWindow: window(year, month, day),
    estimate: {
      standardPence: 10_000,
      commitmentPence: 500,
      subtotalPence: 9_500,
      taxPence: 400,
      shippingPence: 0,
      totalPence: 9_900,
    },
    shipTo: address,
    phone: "07700900123",
    frequency: "monthly",
    billingAddress: address,
    token: { brand: "Visa", last4: "4242", expiryMonth: 12, expiryYear: 2028 },
  };
}
