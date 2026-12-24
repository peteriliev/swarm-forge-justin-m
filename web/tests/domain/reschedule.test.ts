import { describe, expect, it } from "vitest";
import { rescheduleOrder, rescheduleRange } from "../../app/domain/reschedule";
import type { DeliveryOrder } from "../../app/domain/types";

const BASE = { year: 2021, month: 1, day: 1 };
const NOW = new Date("2020-12-01T00:00:00.000Z");
const MAX_DELAY =
  "This delivery has reached the maximum delay. A delivery must be completed before you can skip or reschedule again.";
const TOO_SOON = "Choose a start date at least 7 days from now.";
const LOCKED = "This order is being processed and cannot be changed.";
const FORMAT = "Enter the date as yyyy-mm-dd.";

describe("reschedule within a week", () => {
  it("moves the window and recomputes the cut-off", () => {
    const result = rescheduleOrder(order(), "2021-01-08", NOW, BASE);
    expect(result).toEqual({ ok: true, order: expect.objectContaining({ window: {
      start: { year: 2021, month: 1, day: 8 },
      end: { year: 2021, month: 1, day: 11 },
      cutoff: { year: 2021, month: 1, day: 1 },
    } }) });
  });

  it("accepts exactly 7 days either way", () => {
    expect(rescheduleOrder(order(), "2020-12-25", NOW, BASE).ok).toBe(true);
    expect(rescheduleOrder(order(), "2021-01-08", NOW, BASE).ok).toBe(true);
  });

  it("keeps the standard window and everything else on the order", () => {
    const before = order();
    const result = rescheduleOrder(before, "2021-01-05", NOW, BASE);
    expect(result.ok && result.order.standardWindow).toEqual(before.standardWindow);
    expect(result.ok && result.order.lines).toEqual(before.lines);
    expect(before.window.start.day).toBe(1);
  });

  it("accepts the same date again", () => {
    expect(rescheduleOrder(order(), "2021-01-01", NOW, BASE).ok).toBe(true);
  });
});

describe("reschedule refusals", () => {
  it.each(["2021-01-09", "2020-12-24"])("refuses %s as past the maximum delay", (date) => {
    expect(rescheduleOrder(order(), date, NOW, BASE)).toEqual({ ok: false, error: MAX_DELAY });
  });

  it("judges against the original week, not the last saved date", () => {
    const moved = { ...order(), window: windowStarting(8) };
    expect(rescheduleOrder(moved, "2021-01-04", NOW, BASE).ok).toBe(true);
    expect(rescheduleOrder(moved, "2021-01-09", NOW, BASE)).toEqual({ ok: false, error: MAX_DELAY });
  });

  it("refuses a start whose cut-off has already passed", () => {
    const late = new Date("2020-12-20T00:00:00.000Z");
    expect(rescheduleOrder(order(), "2020-12-25", late, BASE)).toEqual({ ok: false, error: TOO_SOON });
  });

  it("refuses a start whose cut-off is exactly now", () => {
    const edge = new Date("2020-12-18T00:00:00.000Z");
    expect(rescheduleOrder(order(), "2020-12-25", edge, BASE)).toEqual({ ok: false, error: TOO_SOON });
    const before = new Date("2020-12-17T23:59:00.000Z");
    expect(rescheduleOrder(order(), "2020-12-25", before, BASE).ok).toBe(true);
  });

  it.each(["Processing", "Dispatched", "Delivered"] as const)("refuses a %s order as locked", (status) => {
    expect(rescheduleOrder({ ...order(), status }, "2021-01-02", NOW, BASE)).toEqual({ ok: false, error: LOCKED });
  });

  it("refuses a date that is not yyyy-mm-dd", () => {
    expect(rescheduleOrder(order(), "next friday", NOW, BASE)).toEqual({ ok: false, error: FORMAT });
  });

  it("checks the lock before the date", () => {
    expect(rescheduleOrder({ ...order(), status: "Processing" }, "nope", NOW, BASE)).toEqual({ ok: false, error: LOCKED });
  });
});

describe("reschedule and the 90 day gap", () => {
  const march = {
    ...order(),
    window: { ...windowStarting(1), start: { year: 2021, month: 4, day: 1 } },
    standardWindow: { ...windowStarting(1), start: { year: 2021, month: 4, day: 1 } },
  };

  it("refuses a start more than 90 days after the last delivery", () => {
    expect(rescheduleOrder(march, "2021-04-08", NOW, BASE)).toEqual({ ok: false, error: MAX_DELAY });
  });

  it("accepts exactly 90 days after the last delivery", () => {
    expect(rescheduleOrder(march, "2021-04-01", NOW, BASE).ok).toBe(true);
    expect(rescheduleOrder(march, "2021-03-25", NOW, BASE).ok).toBe(true);
  });

  it("caps the latest start of the range at 90 days", () => {
    expect(rescheduleRange(march, BASE).latest).toEqual({ year: 2021, month: 4, day: 1 });
    expect(rescheduleRange(march, BASE).earliest).toEqual({ year: 2021, month: 3, day: 25 });
  });
});

describe("reschedule range", () => {
  it("is seven days either side of the standard start", () => {
    expect(rescheduleRange(order(), BASE)).toEqual({
      earliest: { year: 2020, month: 12, day: 25 },
      latest: { year: 2021, month: 1, day: 8 },
    });
  });

  it("does not move when the order is rescheduled", () => {
    expect(rescheduleRange({ ...order(), window: windowStarting(8) }, BASE).latest.day).toBe(8);
  });
});

function windowStarting(day: number) {
  return {
    start: { year: 2021, month: 1, day },
    end: { year: 2021, month: 1, day: day + 3 },
    cutoff: { year: 2020, month: 12, day: day + 24 },
  };
}

function order(): DeliveryOrder {
  const address = { line1: "1 Example Street", line2: "", city: "London", postcode: "SW1A 1AA" };
  return {
    id: "ORD-00000001",
    subscriptionId: "SUB-00000001",
    customerId: "cust-amber",
    status: "Scheduled",
    lines: [{ sku: "heets-amber", quantity: 2, unitPence: 4_750 }],
    window: windowStarting(1),
    standardWindow: windowStarting(1),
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
