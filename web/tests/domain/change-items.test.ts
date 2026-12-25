import { describe, expect, it } from "vitest";
import { changeItems, standardQuantities, type ChangeDeps } from "../../app/domain/change-items";
import { listPrice } from "../../app/domain/flavours";
import type { DeliveryOrder, Frequency, Subscription, UnitPrice } from "../../app/domain/types";

const WIREFRAME = { "heets-amber": 2, "heets-yellow": 1, "veev-classic-auburn": 2 };
const LIMITS = "A minimum of 2 cartons and a maximum of 5 cartons apply to the whole order.";
const BIWEEKLY = "Every 2 weeks orders must be exactly 2 cartons.";
const EMPTY_TYPE = "Choose at least one carton for each product type you select.";
const NOT_EDITABLE = "This subscription cannot be changed right now.";

describe("change items before the cut-off", () => {
  it("replaces the standard lines and re-estimates the scheduled order", () => {
    const run = harness();
    const result = changeItems(subscription(), order("Scheduled"), ["HEETS", "VEEV"], WIREFRAME, run.deps);
    expect(result).toEqual({ ok: true });
    const saved = run.subscriptions[0];
    expect(saved?.standardOrder.lines.map((line) => [line.sku, line.quantity])).toEqual([
      ["heets-amber", 2],
      ["heets-yellow", 1],
      ["veev-classic-auburn", 2],
      ["iqos-cleaning-sticks", 1],
    ]);
    const edited = run.orders[0];
    expect(edited?.lines).toEqual(saved?.standardOrder.lines);
    expect(edited?.estimate.totalPence).toBe(18_250);
    expect(run.outbox).toEqual(["order_changed"]);
  });

  it("leaves frequency, window, status and the order's own details alone", () => {
    const run = harness();
    changeItems(subscription("biweekly"), order("Scheduled"), ["HEETS"], { "heets-yellow": 2 }, run.deps);
    const saved = run.subscriptions[0];
    expect(saved?.standardOrder.frequency).toBe("biweekly");
    expect(saved?.standardOrder.window).toEqual(subscription().standardOrder.window);
    expect(saved?.status).toBe("Active");
    expect(run.orders[0]).toEqual({ ...order("Scheduled"), lines: run.orders[0]?.lines, estimate: run.orders[0]?.estimate });
  });

  it("prices from the current catalogue", () => {
    const cheaper = (sku: string): UnitPrice => ({ ...listPrice(sku), commitmentPence: 4_500 });
    const run = harness(cheaper);
    changeItems(subscription(), order("Scheduled"), ["HEETS"], { "heets-amber": 2 }, run.deps);
    expect(run.orders[0]?.estimate.totalPence).toBe(9_400);
  });
});

describe("change items after the cut-off", () => {
  it.each(["Processing", "Dispatched"] as const)("changes only the standard order of a %s order", (status) => {
    const run = harness();
    const result = changeItems(subscription(), order(status), ["HEETS", "VEEV"], WIREFRAME, run.deps);
    expect(result).toEqual({ ok: true });
    expect(run.subscriptions).toHaveLength(1);
    expect(run.orders).toEqual([]);
    expect(run.outbox).toEqual(["order_changed"]);
  });

  it("changes the standard order when there is no open order", () => {
    const run = harness();
    expect(changeItems(subscription(), undefined, ["HEETS"], { "heets-amber": 3 }, run.deps)).toEqual({ ok: true });
    expect(run.orders).toEqual([]);
  });
});

describe("change items refusals", () => {
  it.each([
    ["monthly", ["HEETS"], { "heets-amber": 1 }, LIMITS],
    ["monthly", ["HEETS"], { "heets-amber": 6 }, LIMITS],
    ["monthly", ["HEETS", "VEEV"], { "heets-amber": 2 }, EMPTY_TYPE],
    ["biweekly", ["HEETS"], { "heets-amber": 3 }, BIWEEKLY],
  ] as const)("refuses %s %j %j", (frequency, types, quantities, error) => {
    const run = harness();
    const result = changeItems(subscription(frequency), order("Scheduled"), [...types], quantities, run.deps);
    expect(result).toEqual({ ok: false, error });
    expect(run.subscriptions).toEqual([]);
    expect(run.orders).toEqual([]);
    expect(run.outbox).toEqual([]);
  });

  it.each(["Paused", "OnHold", "Inactive"] as const)("refuses a %s subscription", (status) => {
    const run = harness();
    const result = changeItems({ ...subscription(), status }, order("Scheduled"), ["HEETS"], { "heets-amber": 2 }, run.deps);
    expect(result).toEqual({ ok: false, error: NOT_EDITABLE });
    expect(run.subscriptions).toEqual([]);
  });
});

describe("changing a held order", () => {
  const held = { ...order("Scheduled"), heldSkus: ["heets-yellow"] };

  it("accepts an OnHold subscription with a held order, clears the hold and activates", () => {
    const run = harness();
    const result = changeItems({ ...subscription(), status: "OnHold", holdStarted: "2020-12-01T00:00:00.000Z" }, held, ["HEETS"], { "heets-turquoise": 2 }, run.deps);
    expect(result).toEqual({ ok: true });
    expect(run.subscriptions[0]?.status).toBe("Active");
    expect(run.subscriptions[0]?.holdStarted).toBeUndefined();
    expect(run.orders[0]?.heldSkus).toBeUndefined();
    expect(run.outbox).toEqual(["order_changed"]);
  });

  it("refuses a line that is still out of stock and saves nothing", () => {
    const run = harness(listPrice, ["heets-yellow"]);
    const result = changeItems({ ...subscription(), status: "OnHold" }, held, ["HEETS"], { "heets-yellow": 2 }, run.deps);
    expect(result).toEqual({ ok: false, error: "A flavour you chose is out of stock." });
    expect(run.subscriptions).toEqual([]);
    expect(run.orders).toEqual([]);
  });

  it("does not check stock for a line with no cartons", () => {
    const run = harness(listPrice, ["heets-yellow"]);
    const result = changeItems(subscription(), order("Scheduled"), ["HEETS"], { "heets-amber": 2, "heets-yellow": 0 }, run.deps);
    expect(result).toEqual({ ok: true });
  });
});

describe("standard quantities", () => {
  it("reads the paid cartons and leaves out the cleaning sticks", () => {
    expect(standardQuantities(subscription().standardOrder.lines)).toEqual({ "heets-amber": 2 });
  });
});

function harness(price: (sku: string) => UnitPrice = listPrice, zero: string[] = []) {
  const subscriptions: Subscription[] = [];
  const orders: DeliveryOrder[] = [];
  const outbox: string[] = [];
  const deps: ChangeDeps = {
    catalogue: { price },
    stock: { available: (sku) => (zero.includes(sku) ? 0 : 100) },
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
