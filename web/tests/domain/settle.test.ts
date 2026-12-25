import { describe, expect, it } from "vitest";
import { listPrice } from "../../app/domain/flavours";
import type { PaymentCapturePort } from "../../app/domain/ports";
import { settleOrder } from "../../app/domain/settle";
import type { DeliveryOrder, Subscription, UnitPrice } from "../../app/domain/types";

type Calls = { orderIds: string[]; amounts: number[]; outbox: string[] };

describe("settle a processing order", () => {
  it("captures the catalogue total once and marks the order paid", () => {
    const run = settle(order("Processing"));
    expect(run.calls.orderIds).toEqual(["ORD-00000001"]);
    expect(run.calls.amounts).toEqual([9_900]);
    expect(run.result.order.payment).toBe("Paid");
    expect(run.result.order.status).toBe("Processing");
    expect(run.result.subscription.status).toBe("Active");
    expect(run.calls.outbox).toEqual([]);
  });

  it("writes a snapshot with the re-rated lines and estimate", () => {
    const snapshot = settle(order("Processing")).result.order.snapshot;
    expect(snapshot?.estimate.totalPence).toBe(9_900);
    expect(snapshot?.lines.map((line) => line.sku)).toEqual(["heets-amber", "iqos-cleaning-sticks"]);
  });

  it("charges the price in force, not the sign-up estimate", () => {
    const cheaper = (sku: string): UnitPrice => ({ ...listPrice(sku), commitmentPence: 4_500 });
    const run = settle(order("Processing"), { price: cheaper });
    expect(run.calls.amounts).toEqual([9_400]);
    expect(run.result.order.snapshot?.estimate.standardPence).toBe(10_000);
    expect(run.result.order.snapshot?.estimate.subtotalPence).toBe(9_000);
    expect(run.result.order.snapshot?.lines[0]?.unitPence).toBe(4_500);
  });

  it("keeps the sign-up estimate on the order", () => {
    const before = order("Processing");
    expect(settle(before).result.order.estimate).toEqual(before.estimate);
  });

  it("puts the subscription on hold and records payment_failed on a decline", () => {
    const run = settle(order("Processing"), { approve: false });
    expect(run.calls.orderIds).toHaveLength(1);
    expect(run.result.order.payment).toBe("Declined");
    expect(run.result.subscription.status).toBe("OnHold");
    expect(run.calls.outbox).toEqual(["payment_failed"]);
  });

  it("starts the hold timer when a decline puts the subscription OnHold", () => {
    const run = settle(order("Processing"), { approve: false });
    expect(run.result.subscription.holdStarted).toBe("2020-12-25T00:01:00.000Z");
  });

  it("passes the stored token to the capture port", () => {
    const tokens: unknown[] = [];
    settle(order("Processing"), { onToken: (token) => tokens.push(token) });
    expect(tokens).toEqual([order("Processing").token]);
  });
});

describe("settle leaves other orders alone", () => {
  it("does nothing to a Scheduled order", () => {
    const run = settle(order("Scheduled"));
    expect(run.calls.orderIds).toHaveLength(0);
    expect(run.result.order.payment).toBeUndefined();
  });

  it.each(["Paid", "Declined"] as const)("does not capture an order already %s", (payment) => {
    const run = settle({ ...order("Processing"), payment });
    expect(run.calls.orderIds).toHaveLength(0);
    expect(run.result.order.payment).toBe(payment);
    expect(run.result.subscription.status).toBe("Active");
  });
});

type Options = {
  approve?: boolean;
  price?: (sku: string) => UnitPrice;
  onToken?: (token: unknown) => void;
};

function settle(target: DeliveryOrder, options: Options = {}) {
  const calls: Calls = { orderIds: [], amounts: [], outbox: [] };
  const capture: PaymentCapturePort = {
    count: () => calls.orderIds.length,
    refund: () => undefined,
    take: (orderId, amount, token) => {
      calls.orderIds.push(orderId);
      calls.amounts.push(amount);
      options.onToken?.(token);
      return { approved: options.approve ?? true };
    },
  };
  const deps = {
    catalogue: { price: options.price ?? listPrice },
    capture,
    clock: { now: () => new Date("2020-12-25T00:01:00.000Z") },
    outbox: { append: (name: string) => calls.outbox.push(name), names: () => calls.outbox },
  };
  return { calls, result: settleOrder(target, subscription(), deps) };
}

function subscription(): Subscription {
  return {
    id: "SUB-00000001",
    customerId: "cust-amber",
    status: "Active",
    termsVersion: "cpd-gtc-2020-08",
    marketingOptIn: false,
    standardOrder: { frequency: "monthly", lines: [], window: window() },
  };
}

function window() {
  return {
    start: { year: 2021, month: 1, day: 1 },
    end: { year: 2021, month: 1, day: 4 },
    cutoff: { year: 2020, month: 12, day: 25 },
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
