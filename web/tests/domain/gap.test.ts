import { describe, expect, it } from "vitest";
import { gapBase, withinMaxGap } from "../../app/domain/gap";
import type { DeliveryOrder } from "../../app/domain/types";

const JAN = { year: 2021, month: 1, day: 1 };

describe("gap base", () => {
  it("is the start of the last delivered order's window", () => {
    const orders = [
      order("Delivered", 1),
      order("Delivered", 8),
      order("Cancelled", 20),
      order("Scheduled", 28),
    ];
    expect(gapBase(orders, orders[3] as DeliveryOrder)).toEqual({ year: 2021, month: 1, day: 8 });
  });

  it("uses the actual window of the delivered order", () => {
    const delivered = { ...order("Delivered", 8), standardWindow: window(1) };
    expect(gapBase([delivered], order("Scheduled", 28)).day).toBe(8);
  });

  it("does not measure across a pause", () => {
    const orders = [
      order("Delivered", 1),
      { ...order("Cancelled", 8), reason: "pause" as const },
      order("Scheduled", 28),
    ];
    const open = orders[2] as DeliveryOrder;
    expect(gapBase(orders, { ...open, standardWindow: window(28) })).toEqual({ year: 2021, month: 1, day: 28 });
  });

  it("measures from a delivery that follows the pause", () => {
    const orders = [
      { ...order("Cancelled", 8), reason: "pause" as const },
      order("Delivered", 20),
      order("Scheduled", 28),
    ];
    expect(gapBase(orders, orders[2] as DeliveryOrder).day).toBe(20);
  });

  it("still measures across a skip", () => {
    const orders = [
      order("Delivered", 1),
      { ...order("Cancelled", 8), reason: "skip" as const },
      order("Scheduled", 28),
    ];
    expect(gapBase(orders, orders[2] as DeliveryOrder).day).toBe(1);
  });

  it("falls back to the open order's standard start when nothing was delivered", () => {
    const open = { ...order("Scheduled", 8), standardWindow: window(1) };
    expect(gapBase([open], open)).toEqual(JAN);
  });
});

describe("maximum gap", () => {
  it("allows exactly 90 days and refuses 91", () => {
    expect(withinMaxGap(JAN, { year: 2021, month: 4, day: 1 })).toBe(true);
    expect(withinMaxGap(JAN, { year: 2021, month: 4, day: 2 })).toBe(false);
  });

  it("allows an earlier start", () => {
    expect(withinMaxGap(JAN, { year: 2020, month: 12, day: 25 })).toBe(true);
  });
});

function window(day: number) {
  return {
    start: { year: 2021, month: 1, day },
    end: { year: 2021, month: 1, day: day + 3 },
    cutoff: { year: 2020, month: 12, day: day + 24 },
  };
}

function order(status: DeliveryOrder["status"], day: number): DeliveryOrder {
  const address = { line1: "1 Example Street", line2: "", city: "London", postcode: "SW1A 1AA" };
  return {
    id: `ORD-${day}`,
    subscriptionId: "SUB-00000001",
    customerId: "cust-amber",
    status,
    lines: [],
    window: window(day),
    standardWindow: window(day),
    estimate: { standardPence: 0, commitmentPence: 0, subtotalPence: 0, taxPence: 0, shippingPence: 0, totalPence: 0 },
    shipTo: address,
    phone: "07700900123",
    frequency: "monthly",
    billingAddress: address,
    token: { brand: "Visa", last4: "4242", expiryMonth: 12, expiryYear: 2028 },
  };
}
