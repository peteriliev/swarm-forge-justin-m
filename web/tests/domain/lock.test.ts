import { describe, expect, it } from "vitest";
import { lockIfDue, lockedError } from "../../app/domain/lock";
import type { DeliveryOrder } from "../../app/domain/types";

const BEFORE = new Date("2020-12-24T23:59:00.000Z");
const AT = new Date("2020-12-25T00:00:00.000Z");
const AFTER = new Date("2020-12-25T00:01:00.000Z");
const LOCKED = "This order is being processed and cannot be changed.";

describe("lock at the cut-off", () => {
  it("keeps the order Scheduled one minute before the cut-off", () => {
    expect(lockIfDue(order("Scheduled"), BEFORE).status).toBe("Scheduled");
  });

  it("locks the order at the cut-off instant", () => {
    expect(lockIfDue(order("Scheduled"), AT).status).toBe("Processing");
  });

  it("keeps a locked order locked after the cut-off", () => {
    expect(lockIfDue(order("Scheduled"), AFTER).status).toBe("Processing");
    expect(lockIfDue(order("Processing"), AFTER).status).toBe("Processing");
  });

  it("changes nothing but the status", () => {
    const before = order("Scheduled");
    const after = lockIfDue(before, AFTER);
    expect(after).toEqual({ ...before, status: "Processing" });
    expect(before.status).toBe("Scheduled");
  });

  it("uses the London cut-off in summer time", () => {
    const summer = order("Scheduled", { year: 2021, month: 7, day: 10 }, { year: 2021, month: 7, day: 3 });
    expect(lockIfDue(summer, new Date("2021-07-02T23:59:00.000Z")).status).toBe("Processing");
    expect(lockIfDue(summer, new Date("2021-07-02T22:59:00.000Z")).status).toBe("Scheduled");
  });
});

describe("a locked order", () => {
  it("refuses changes once it is Processing", () => {
    expect(lockedError(order("Processing"))).toBe(LOCKED);
  });

  it("allows changes while it is Scheduled", () => {
    expect(lockedError(order("Scheduled"))).toBeUndefined();
  });
});

function order(
  status: DeliveryOrder["status"],
  start = { year: 2021, month: 1, day: 1 },
  cutoff = { year: 2020, month: 12, day: 25 },
): DeliveryOrder {
  return {
    id: "ORD-00000001",
    subscriptionId: "SUB-00000001",
    customerId: "cust-amber",
    status,
    lines: [{ sku: "heets-amber", quantity: 2, unitPence: 4750 }],
    window: { start, end: { ...start, day: start.day + 3 }, cutoff },
    standardWindow: { start, end: { ...start, day: start.day + 3 }, cutoff },
    estimate: {
      standardPence: 10000,
      commitmentPence: 500,
      subtotalPence: 9500,
      taxPence: 400,
      shippingPence: 0,
      totalPence: 9900,
    },
    shipTo: { line1: "1 Example Street", line2: "", city: "London", postcode: "SW1A 1AA" },
    phone: "07700900123",
    frequency: "monthly",
    billingAddress: { line1: "1 Example Street", line2: "", city: "London", postcode: "SW1A 1AA" },
    token: { brand: "Visa", last4: "4242", expiryMonth: 12, expiryYear: 2028 },
  };
}
