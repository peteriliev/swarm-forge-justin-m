import { describe, expect, it } from "vitest";
import { listPrice } from "../../app/domain/flavours";
import { historyRows, pageRows } from "../../app/domain/history";
import type { DeliveryOrder, Estimate, OrderLine } from "../../app/domain/types";
import type { UnitPrice } from "../../app/domain/types";

const AMBER: OrderLine = { sku: "heets-amber", quantity: 2, unitPence: 4_750 };
const STICKS: OrderLine = { sku: "iqos-cleaning-sticks", quantity: 1, unitPence: 0 };
const STORED: Estimate = {
  standardPence: 10_000,
  commitmentPence: 500,
  subtotalPence: 9_500,
  taxPence: 400,
  shippingPence: 0,
  totalPence: 9_900,
};

function order(id: string, day: number, change: Partial<DeliveryOrder> = {}): DeliveryOrder {
  return {
    id,
    subscriptionId: "SUB-00000001",
    status: "Scheduled",
    lines: [AMBER, STICKS],
    window: { start: { year: 2021, month: 1, day }, end: { year: 2021, month: 1, day }, cutoff: { year: 2020, month: 12, day } },
    estimate: STORED,
    ...change,
  } as DeliveryOrder;
}

const CHEAPER = (sku: string): UnitPrice => ({ ...listPrice(sku), commitmentPence: 4_500 });

describe("historyRows order and scope", () => {
  it("sorts by window start, newest first", () => {
    const rows = historyRows("SUB-00000001", [order("A", 1), order("C", 15), order("B", 8)], listPrice);
    expect(rows.map((row) => row.order.id)).toEqual(["C", "B", "A"]);
  });

  it("puts the later-created order first for the same start", () => {
    const rows = historyRows("SUB-00000001", [order("A", 1), order("B", 1), order("C", 1)], listPrice);
    expect(rows.map((row) => row.order.id)).toEqual(["C", "B", "A"]);
  });

  it("sorts by year and month before day", () => {
    const later = order("L", 1, { window: { ...order("L", 1).window, start: { year: 2021, month: 2, day: 1 } } });
    const earlier = order("E", 28);
    expect(historyRows("SUB-00000001", [earlier, later], listPrice).map((row) => row.order.id)).toEqual(["L", "E"]);
    const lastYear = order("Y", 28, { window: { ...order("Y", 1).window, start: { year: 2020, month: 12, day: 28 } } });
    expect(historyRows("SUB-00000001", [lastYear, earlier], listPrice).map((row) => row.order.id)).toEqual(["E", "Y"]);
  });

  it("lists only this subscription's orders and every status", () => {
    const orders = [
      order("A", 1, { status: "Delivered" }),
      order("B", 8, { status: "Cancelled" }),
      order("C", 15, { status: "Undelivered" }),
      order("D", 22, { subscriptionId: "SUB-00000002" }),
    ];
    expect(historyRows("SUB-00000001", orders, listPrice).map((row) => row.order.id)).toEqual(["C", "B", "A"]);
  });
});

describe("historyRows totals", () => {
  const snapshot = { lines: [AMBER, STICKS], estimate: STORED };

  it.each(["Paid", "Refunded"] as const)("uses the stored snapshot for a %s order whatever the catalogue says", (payment) => {
    const rows = historyRows("SUB-00000001", [order("A", 1, { payment, snapshot })], CHEAPER);
    expect(rows[0]?.captured).toBe(true);
    expect(rows[0]?.estimate.totalPence).toBe(9_900);
    expect(rows[0]?.lines).toEqual(snapshot.lines);
  });

  it("estimates a Scheduled order from the current catalogue", () => {
    const rows = historyRows("SUB-00000001", [order("A", 1)], CHEAPER);
    expect(rows[0]?.captured).toBe(false);
    expect(rows[0]?.estimate.totalPence).toBe(9_400);
    expect(rows[0]?.lines.map((line) => line.sku)).toEqual(["heets-amber", "iqos-cleaning-sticks"]);
  });

  it("estimates a declined order and a Paid order without a snapshot", () => {
    const declined = order("A", 1, { payment: "Declined", snapshot });
    const unsnapshotted = order("B", 8, { payment: "Paid" });
    const rows = historyRows("SUB-00000001", [declined, unsnapshotted], listPrice);
    expect(rows.map((row) => row.captured)).toEqual([false, false]);
  });
});

describe("pageRows", () => {
  const rows = Array.from({ length: 9 }, (_, index) => index);

  it("shows eight rows and offers more when there are nine", () => {
    expect(pageRows(rows, false)).toEqual({ rows: rows.slice(0, 8), more: true });
  });

  it("shows exactly eight rows without more", () => {
    expect(pageRows(rows.slice(0, 8), false)).toEqual({ rows: rows.slice(0, 8), more: false });
  });

  it("shows everything and no more when all is asked for", () => {
    expect(pageRows(rows, true)).toEqual({ rows, more: false });
  });

  it("handles an empty list", () => {
    expect(pageRows([], false)).toEqual({ rows: [], more: false });
  });
});
