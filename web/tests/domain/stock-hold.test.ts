import { describe, expect, it } from "vitest";
import { listPrice } from "../../app/domain/flavours";
import { editable, guardStock, heldFlavourNotices } from "../../app/domain/stock-hold";
import type {
  CustomerProfile,
  DeliveryOrder,
  DeliveryWindow,
  Frequency,
  OrderLine,
  Subscription,
  SubscriptionStatus,
} from "../../app/domain/types";

const AMBER: OrderLine = { sku: "heets-amber", quantity: 2, unitPence: 4_750 };
const YELLOW: OrderLine = { sku: "heets-yellow", quantity: 1, unitPence: 4_750 };
const STICKS: OrderLine = { sku: "iqos-cleaning-sticks", quantity: 1, unitPence: 0 };
const BEFORE_CUTOFF = new Date("2020-12-24T23:59:00.000Z");
const AT_CUTOFF = new Date("2020-12-25T00:00:00.000Z");

function window(year: number, month: number, day: number): DeliveryWindow {
  const cutoff = new Date(Date.UTC(year, month - 1, day - 7));
  return {
    start: { year, month, day },
    end: { year, month, day: day + 3 },
    cutoff: { year: cutoff.getUTCFullYear(), month: cutoff.getUTCMonth() + 1, day: cutoff.getUTCDate() },
  };
}

const JAN = window(2021, 1, 1);

function subscription(status: SubscriptionStatus = "Active", frequency: Frequency = "monthly"): Subscription {
  return {
    id: "SUB-00000001",
    customerId: "cust-amber",
    status,
    termsVersion: "cpd-gtc-2020-08",
    marketingOptIn: false,
    standardOrder: { frequency, lines: [AMBER, YELLOW, STICKS], window: JAN },
  };
}

function order(status: DeliveryOrder["status"] = "Scheduled", heldSkus?: string[]): DeliveryOrder {
  return {
    id: "ORD-00000001",
    subscriptionId: "SUB-00000001",
    customerId: "cust-amber",
    status,
    heldSkus,
    lines: [AMBER, YELLOW, STICKS],
    window: JAN,
    standardWindow: JAN,
  } as DeliveryOrder;
}

function harness(zero: string[] = []) {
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
    stock: { available: (sku: string) => (zero.includes(sku) ? 0 : 100) },
  };
  return { deps, saved };
}

describe("holding a Scheduled order", () => {
  it("holds the order and the subscription for a paid line at stock 0 and records out_of_stock once", () => {
    const { deps, saved } = harness(["heets-yellow"]);
    guardStock(order(), subscription(), BEFORE_CUTOFF, deps);
    expect(saved.orders).toEqual([order("Scheduled", ["heets-yellow"])]);
    expect(saved.subscriptions.map((item) => item.status)).toEqual(["OnHold"]);
    expect(saved.outbox).toEqual(["out_of_stock"]);
  });

  it("starts the hold timer at the projection instant", () => {
    const { deps, saved } = harness(["heets-yellow"]);
    guardStock(order(), subscription(), BEFORE_CUTOFF, deps);
    expect(saved.subscriptions[0]?.holdStarted).toBe("2020-12-24T23:59:00.000Z");
  });

  it("names every out-of-stock paid line", () => {
    const { deps, saved } = harness(["heets-amber", "heets-yellow"]);
    guardStock(order(), subscription(), BEFORE_CUTOFF, deps);
    expect(saved.orders[0]?.heldSkus).toEqual(["heets-amber", "heets-yellow"]);
  });

  it("treats a negative level as out of stock", () => {
    const { deps, saved } = harness();
    const negative = { ...deps, stock: { available: (sku: string) => (sku === "heets-yellow" ? -1 : 5) } };
    guardStock(order(), subscription(), BEFORE_CUTOFF, negative);
    expect(saved.orders[0]?.heldSkus).toEqual(["heets-yellow"]);
  });

  it("does not hold at a stock level of 1", () => {
    const { deps, saved } = harness();
    const low = { ...deps, stock: { available: () => 1 } };
    guardStock(order(), subscription(), BEFORE_CUTOFF, low);
    expect(saved).toEqual({ subscriptions: [], orders: [], outbox: [] });
  });

  it("ignores the cleaning sticks line", () => {
    const { deps, saved } = harness(["iqos-cleaning-sticks"]);
    guardStock(order(), subscription(), BEFORE_CUTOFF, deps);
    expect(saved).toEqual({ subscriptions: [], orders: [], outbox: [] });
  });

  it("does nothing when every paid line is in stock", () => {
    const { deps, saved } = harness();
    guardStock(order(), subscription(), BEFORE_CUTOFF, deps);
    expect(saved).toEqual({ subscriptions: [], orders: [], outbox: [] });
  });

  it.each(["Processing", "Dispatched", "Delivered", "Cancelled"] as const)("never holds a %s order", (status) => {
    const { deps, saved } = harness(["heets-yellow"]);
    guardStock(order(status), subscription(), BEFORE_CUTOFF, deps);
    expect(saved).toEqual({ subscriptions: [], orders: [], outbox: [] });
  });

  it.each(["Paused", "Inactive", "OnHold"] as const)("does not hold for a %s subscription", (status) => {
    const { deps, saved } = harness(["heets-yellow"]);
    guardStock(order(), subscription(status), BEFORE_CUTOFF, deps);
    expect(saved).toEqual({ subscriptions: [], orders: [], outbox: [] });
  });

  it("keeps an already held order held and does not record it again", () => {
    const { deps, saved } = harness();
    guardStock(order("Scheduled", ["heets-yellow"]), subscription("OnHold"), BEFORE_CUTOFF, deps);
    expect(saved).toEqual({ subscriptions: [], orders: [], outbox: [] });
  });
});

describe("a held order at its cut-off", () => {
  const held = order("Scheduled", ["heets-yellow"]);

  it("is cancelled with the out_of_stock reason and replaced by the next standard window", () => {
    const { deps, saved } = harness();
    guardStock(held, subscription("OnHold"), AT_CUTOFF, deps);
    expect(saved.orders[0]).toEqual({ ...held, status: "Cancelled", reason: "out_of_stock" });
    expect(saved.orders[1]).toMatchObject({ id: "ORD-00000002", status: "Scheduled" });
    expect(saved.orders[1]?.window.start).toEqual({ year: 2021, month: 2, day: 1 });
    expect(saved.orders[1]?.heldSkus).toBeUndefined();
    expect(saved.subscriptions.map((item) => item.status)).toEqual(["Active"]);
    expect(saved.outbox).toEqual([]);
  });

  it("holds the replacement again while the stock is still 0", () => {
    const { deps, saved } = harness(["heets-yellow"]);
    guardStock(held, subscription("OnHold"), AT_CUTOFF, deps);
    expect(saved.orders[2]).toMatchObject({ id: "ORD-00000002", heldSkus: ["heets-yellow"] });
    expect(saved.subscriptions.map((item) => item.status)).toEqual(["Active", "OnHold"]);
    expect(saved.outbox).toEqual(["out_of_stock"]);
  });

  it("keeps the original hold start when the replacement is held again", () => {
    const { deps, saved } = harness(["heets-yellow"]);
    const since = { ...subscription("OnHold"), holdStarted: "2020-12-01T00:00:00.000Z" };
    guardStock(held, since, AT_CUTOFF, deps);
    expect(saved.subscriptions[1]?.holdStarted).toBe("2020-12-01T00:00:00.000Z");
  });

  it("clears the hold start when the replacement is not held", () => {
    const { deps, saved } = harness();
    const since = { ...subscription("OnHold"), holdStarted: "2020-12-01T00:00:00.000Z" };
    guardStock(held, since, AT_CUTOFF, deps);
    expect(saved.subscriptions[0]?.holdStarted).toBeUndefined();
  });

  it("steps fourteen days when bi-weekly", () => {
    const { deps, saved } = harness();
    guardStock(held, subscription("OnHold", "biweekly"), AT_CUTOFF, deps);
    expect(saved.orders[1]?.window.start).toEqual({ year: 2021, month: 1, day: 15 });
  });

  it("is not rolled one minute before the cut-off", () => {
    const { deps, saved } = harness();
    guardStock(held, subscription("OnHold"), BEFORE_CUTOFF, deps);
    expect(saved.orders).toEqual([]);
  });

  it("is left alone when the subscription is not OnHold", () => {
    const { deps, saved } = harness();
    guardStock(held, subscription("Active"), AT_CUTOFF, deps);
    expect(saved.orders).toEqual([]);
  });
});

describe("editable", () => {
  it.each([
    ["an Active subscription", subscription("Active"), order(), true],
    ["an Active subscription with no order", subscription("Active"), undefined, true],
    ["an Active subscription with a pending cancellation", { ...subscription("Active"), cancelPending: true }, order(), false],
    ["an OnHold subscription with a held order", subscription("OnHold"), order("Scheduled", ["heets-yellow"]), true],
    ["an OnHold subscription with an empty hold marker", subscription("OnHold"), order("Scheduled", []), false],
    ["an OnHold subscription with an unheld order", subscription("OnHold"), order("Processing"), false],
    ["an OnHold subscription with no order", subscription("OnHold"), undefined, false],
    ["a Paused subscription", subscription("Paused"), order(), false],
    ["an Inactive subscription", subscription("Inactive"), order(), false],
  ])("%s: %s", (_name, target, open, expected) => {
    expect(editable(target, open)).toBe(expected);
  });
});

describe("heldFlavourNotices", () => {
  it("names each held flavour with its product type", () => {
    const notices = heldFlavourNotices(order("Scheduled", ["heets-yellow", "veev-classic-auburn"]));
    expect(notices).toEqual([
      "Yellow HEETs are currently out of stock and your order can’t be delivered. You can keep the same items for your next delivery, or choose another flavour.",
      "Classic Auburn VEEV are currently out of stock and your order can’t be delivered. You can keep the same items for your next delivery, or choose another flavour.",
    ]);
  });

  it("is empty for an order that is not held", () => {
    expect(heldFlavourNotices(order())).toEqual([]);
  });

  it("skips an unknown sku", () => {
    expect(heldFlavourNotices(order("Scheduled", ["nope"]))).toEqual([]);
  });
});
