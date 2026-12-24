import { describe, expect, it } from "vitest";
import { placeOrder } from "../../app/domain/place-order";
import type { PlaceOrderCommand, PlaceOrderDeps } from "../../app/domain/place-order";
import { listPrice } from "../../app/domain/flavours";
import { projectSubscription } from "../../app/domain/project";
import type {
  CataloguePort,
  DeliveryStore,
  IdSource,
  OutboxPort,
  PaymentCapturePort,
  ProfilePort,
  SubscriptionStore,
} from "../../app/domain/ports";
import type { CustomerProfile, Subscription } from "../../app/domain/types";

const ALREADY_MESSAGE =
  "It looks like you already have a subscription set up. However, if you'd like a change, you can change your order.";
const STORED_STATUSES = ["Active", "Paused", "OnHold", "Inactive"] as const;

const NOW = new Date("2020-12-01T00:00:00.000Z");
const STORED_NAME = "Anne-Marie O'Neil";

describe("place order", () => {
  it("does not call capture and appends subscription_confirmed", () => {
    let captured = 0;
    const harness = createHarness({
      onCapture: () => {
        captured += 1;
      },
    });
    const result = placeOrder(validCommand(), harness.deps);
    expect(result.ok).toBe(true);
    expect(captured).toBe(0);
    expect(harness.outbox).toContain("subscription_confirmed");
  });

  it("stores the ordered mix and its estimate", () => {
    const harness = createHarness();
    const quantities = { "heets-amber": 2, "heets-yellow": 1, "veev-classic-auburn": 2 };
    const result = placeOrder(validCommand({ quantities }), harness.deps);
    expect(result.ok).toBe(true);
    if (!result.ok) {
      return;
    }
    expect(result.subscription.standardOrder.lines.map((line) => line.sku)).toEqual([
      "heets-amber",
      "heets-yellow",
      "veev-classic-auburn",
      "iqos-cleaning-sticks",
    ]);
    expect(result.delivery.lines).toEqual(result.subscription.standardOrder.lines);
    expect(result.delivery.estimate.totalPence).toBe(18_250);
    expect(result.delivery.standardWindow).toEqual(result.delivery.window);
    expect(result.delivery.frequency).toBe("monthly");
  });

  it("stores the chosen frequency", () => {
    const harness = createHarness();
    const result = placeOrder(validCommand({ frequency: "biweekly" }), harness.deps);
    expect(result.ok).toBe(true);
    expect(harness.subscriptions[0]?.standardOrder.frequency).toBe("biweekly");
  });

  it("refuses every 2 weeks unless the cartons total 2", () => {
    const harness = createHarness();
    const quantities = { "heets-amber": 3 };
    const result = placeOrder(validCommand({ frequency: "biweekly", quantities }), harness.deps);
    expect(result).toEqual({ ok: false, error: "Every 2 weeks orders must be exactly 2 cartons." });
    expect(harness.subscriptions).toHaveLength(0);
    expect(harness.outbox).toHaveLength(0);
  });

  it("refuses a monthly order outside 2 to 5 cartons", () => {
    const harness = createHarness();
    const result = placeOrder(validCommand({ quantities: { "heets-amber": 6 } }), harness.deps);
    expect(result.ok).toBe(false);
    expect(harness.subscriptions).toHaveLength(0);
  });

  it("fails a missing name before a subscription exists", () => {
    const harness = createHarness();
    const result = placeOrder(validCommand({ fullName: "" }), harness.deps);
    expect(result.ok).toBe(false);
    expect(harness.subscriptions).toHaveLength(0);
    expect(harness.outbox).toHaveLength(0);
  });

  it("stores Anne-Marie O'Neil unchanged", () => {
    const harness = createHarness();
    const result = placeOrder(validCommand(), harness.deps);
    expect(result.ok).toBe(true);
    expect(harness.profiles[0]?.fullName).toBe(STORED_NAME);
  });

  it("invokes project and leaves the subscription Active", () => {
    const seen: Date[] = [];
    const harness = createHarness({
      onProject: (instant) => {
        seen.push(instant);
      },
    });
    const result = placeOrder(validCommand(), harness.deps);
    expect(seen).toEqual([NOW]);
    expect(result.ok).toBe(true);
    if (!result.ok) {
      return;
    }
    expect(result.subscription.status).toBe("Active");
    expect(projectSubscription(result.subscription, NOW).status).toBe("Active");
  });

  it.each(STORED_STATUSES)("does not create a second row when the status is %s", (status) => {
    expectStillOne(status);
  });

  it("subscribes a different customer while another subscription exists", () => {
    expectSecondCustomer();
  });
});

function validCommand(overrides: Partial<PlaceOrderCommand> = {}): PlaceOrderCommand {
  return {
    customerId: "cust-amber",
    fullName: STORED_NAME,
    phone: "07700900123",
    address: {
      line1: "1 Example Street",
      line2: "",
      city: "London",
      postcode: "SW1A 1AA",
    },
    token: {
      brand: "Visa",
      last4: "4242",
      expiryMonth: 12,
      expiryYear: 2028,
    },
    window: {
      start: { year: 2021, month: 1, day: 1 },
      end: { year: 2021, month: 1, day: 4 },
      cutoff: { year: 2020, month: 12, day: 25 },
    },
    quantities: { "heets-amber": 2 },
    frequency: "monthly",
    termsVersion: "cpd-gtc-2020-08",
    marketingOptIn: true,
    ...overrides,
  };
}

type Allocation = {
  subscriptions: number;
  deliveries: number;
  captures: number;
};

type HarnessOptions = {
  onProject?: (instant: Date) => void;
  onCapture?: () => void;
  existing?: Subscription[];
  ids?: IdSource;
};

type Harness = {
  deps: PlaceOrderDeps;
  subscriptions: Subscription[];
  profiles: CustomerProfile[];
  outbox: string[];
};

type Stores = {
  subscriptions: Subscription[];
  profiles: CustomerProfile[];
  outbox: string[];
};

function createHarness(options: HarnessOptions = {}): Harness {
  const stores = emptyStores();
  seed(stores, options.existing ?? []);
  return {
    deps: harnessDeps(stores, options),
    subscriptions: stores.subscriptions,
    profiles: stores.profiles,
    outbox: stores.outbox,
  };
}

function seed(stores: Stores, existing: Subscription[]): void {
  for (const subscription of existing) {
    stores.subscriptions.push(subscription);
  }
}

function emptyStores(): Stores {
  return { subscriptions: [], profiles: [], outbox: [] };
}

function harnessDeps(stores: Stores, options: HarnessOptions): PlaceOrderDeps {
  return {
    clock: { now: () => NOW },
    project: (instant) => {
      options.onProject?.(instant);
    },
    catalogue: amberCatalogue(),
    profiles: profilePort(stores.profiles),
    subscriptions: subscriptionPort(stores.subscriptions),
    deliveries: deliveryPort(),
    outbox: outboxPort(stores.outbox),
    capture: capturePort(options),
    ids: options.ids ?? fixedIds(),
  };
}

function amberCatalogue(): CataloguePort {
  return {
    price: (sku) => listPrice(sku),
  };
}

function profilePort(profiles: CustomerProfile[]): ProfilePort {
  return {
    save: (profile) => {
      profiles.push(profile);
    },
    find: (customerId) => profiles.find((profile) => profile.customerId === customerId),
  };
}

function subscriptionPort(subscriptions: Subscription[]): SubscriptionStore {
  return {
    save: (subscription) => {
      subscriptions.push(subscription);
    },
    list: () => subscriptions,
  };
}

function deliveryPort(): DeliveryStore {
  return { save: () => undefined };
}

function outboxPort(outbox: string[]): OutboxPort {
  return {
    append: (name) => {
      outbox.push(name);
    },
    names: () => outbox,
  };
}

function capturePort(options: HarnessOptions): PaymentCapturePort {
  return {
    count: () => 0,
    refund: () => undefined,
    take: () => {
      options.onCapture?.();
      return { approved: true };
    },
  };
}

function fixedIds(): IdSource {
  return {
    nextSubscription: () => "SUB-00000001",
    nextDelivery: () => "ORD-00000001",
  };
}

function expectStillOne(status: string): void {
  const allocation = noAllocations();
  const seen: Date[] = [];
  const harness = refusedHarness(status, allocation, seen);
  const result = placeOrder(validCommand(), harness.deps);
  expect(result.ok).toBe(false);
  expect(seen).toEqual([NOW]);
  expect(allocation.subscriptions).toBe(0);
  expect(allocation.deliveries).toBe(0);
  expect(allocation.captures).toBe(0);
  expect(harness.subscriptions).toHaveLength(1);
  expect(harness.subscriptions[0]?.status).toBe(status);
  expect(harness.outbox).toHaveLength(0);
  expect(harness.profiles).toHaveLength(0);
  if (result.ok) {
    return;
  }
  expect(result.error).toBe(ALREADY_MESSAGE);
}

function refusedHarness(status: string, allocation: Allocation, seen: Date[]): Harness {
  return createHarness({
    existing: [storedSubscription(status)],
    onProject: (instant) => {
      seen.push(instant);
    },
    onCapture: () => {
      allocation.captures += 1;
    },
    ids: countingIds(allocation),
  });
}

function expectSecondCustomer(): void {
  const allocation = noAllocations();
  const harness = createHarness({
    existing: [storedSubscription("Active")],
    ids: countingIds(allocation),
  });
  const result = placeOrder(validCommand({ customerId: "cust-other" }), harness.deps);
  expect(result.ok).toBe(true);
  expect(harness.subscriptions).toHaveLength(2);
  expect(harness.subscriptions[0]?.id).toBe("SUB-00000001");
  expect(harness.subscriptions[1]?.customerId).toBe("cust-other");
  expect(harness.outbox).toEqual(["subscription_confirmed"]);
  expect(allocation.subscriptions).toBe(1);
  expect(allocation.deliveries).toBe(1);
}

function storedSubscription(status: string): Subscription {
  const command = validCommand();
  return {
    id: "SUB-00000001",
    customerId: command.customerId,
    status: status as Subscription["status"],
    termsVersion: command.termsVersion,
    marketingOptIn: false,
    standardOrder: {
      frequency: "monthly",
      lines: [],
      window: command.window,
    },
  };
}

function countingIds(allocation: Allocation): IdSource {
  return {
    nextSubscription() {
      allocation.subscriptions += 1;
      return "SUB-00000002";
    },
    nextDelivery() {
      allocation.deliveries += 1;
      return "ORD-00000002";
    },
  };
}

function noAllocations(): Allocation {
  return { subscriptions: 0, deliveries: 0, captures: 0 };
}
