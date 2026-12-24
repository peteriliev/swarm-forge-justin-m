import { describe, expect, it } from "vitest";
import {
  changeBillingAddress,
  changePaymentMethod,
  describeToken,
  expiryWarning,
  observeToken,
  removePaymentMethod,
  type PaymentInput,
} from "../../app/domain/payment";
import type { CustomerProfile, DeliveryOrder, PaymentToken } from "../../app/domain/types";

const NOW = new Date("2020-12-01T00:00:00.000Z");
const VISA: PaymentToken = { brand: "Visa", last4: "4242", expiryMonth: 12, expiryYear: 2028 };
const OLD = { line1: "1 Example Street", line2: "", city: "London", postcode: "SW1A 1AA" };
const BILL = { line1: "22 Bill Street", line2: "", city: "Leeds", postcode: "LS1 4AP" };
const CARD: PaymentInput = { method: "Card", pan: "5555555555554444", expiryMonth: "12", expiryYear: "2030" };
const NEW_CARD = { brand: "Mastercard", last4: "4444", expiryMonth: 12, expiryYear: 2030 };

function profile(token: PaymentToken = VISA): CustomerProfile {
  return {
    customerId: "cust-amber",
    fullName: "Amber Buyer",
    phone: "07700900123",
    shipTo: OLD,
    billingAddress: OLD,
    token,
  };
}

function order(status: DeliveryOrder["status"]): DeliveryOrder {
  return { status, shipTo: OLD, billingAddress: OLD, token: VISA } as DeliveryOrder;
}

function deps() {
  const saved = { profiles: [] as CustomerProfile[], orders: [] as DeliveryOrder[], outbox: [] as string[] };
  return {
    saved,
    ports: {
      profiles: { save: (p: CustomerProfile) => saved.profiles.push(p) },
      deliveries: { save: (o: DeliveryOrder) => saved.orders.push(o) },
      outbox: { append: (n: string) => saved.outbox.push(n) },
    },
  };
}

describe("changePaymentMethod", () => {
  it("stores a card on the profile and a Scheduled order and records payment_changed", () => {
    const { ports, saved } = deps();
    const result = changePaymentMethod(profile(), order("Scheduled"), CARD, ports, NOW);
    expect(result).toEqual({ ok: true });
    expect(saved.profiles[0]?.token).toEqual(NEW_CARD);
    expect(saved.orders[0]?.token).toEqual(NEW_CARD);
    expect(saved.outbox).toEqual(["payment_changed"]);
  });

  it.each(["Processing", "Dispatched"] as const)("leaves a %s order untouched", (status) => {
    const { ports, saved } = deps();
    changePaymentMethod(profile(), order(status), CARD, ports, NOW);
    expect(saved.orders).toEqual([]);
    expect(saved.profiles).toHaveLength(1);
  });

  it("stores PayPal and Direct Debit without card fields", () => {
    const { ports, saved } = deps();
    changePaymentMethod(profile(), undefined, { ...CARD, method: "PayPal" }, ports, NOW);
    changePaymentMethod(profile(), undefined, { ...CARD, method: "Direct Debit (Sofort)" }, ports, NOW);
    expect(saved.profiles.map((p) => p.token)).toEqual([{ method: "PayPal" }, { method: "Direct Debit (Sofort)" }]);
  });

  it.each([
    ["a bad number", { pan: "1234" }],
    ["an unknown method", { method: "Cheque" }],
  ])("refuses %s and saves nothing", (_name, change) => {
    const { ports, saved } = deps();
    const result = changePaymentMethod(profile(), order("Scheduled"), { ...CARD, ...change }, ports, NOW);
    expect(result).toEqual({ ok: false, error: "Enter a card number we can store." });
    expect(saved).toEqual({ profiles: [], orders: [], outbox: [] });
  });
});

describe("removePaymentMethod", () => {
  it.each(["Active", "Paused", "OnHold"] as const)("is refused while the subscription is %s", (status) => {
    const { ports, saved } = deps();
    const result = removePaymentMethod(profile(), order("Scheduled"), status, ports);
    expect(result).toEqual({
      ok: false,
      error: "You need a payment method while your subscription is active.",
    });
    expect(saved).toEqual({ profiles: [], orders: [], outbox: [] });
  });

  it("clears the token when Inactive", () => {
    const { ports, saved } = deps();
    expect(removePaymentMethod(profile(), order("Scheduled"), "Inactive", ports)).toEqual({ ok: true });
    expect(saved.profiles[0]?.token).toEqual({ method: "None" });
    expect(saved.orders[0]?.token).toEqual({ method: "None" });
    expect(saved.outbox).toEqual(["payment_changed"]);
  });

  it("does nothing when no method is stored", () => {
    const { ports, saved } = deps();
    const result = removePaymentMethod(profile({ method: "None" }), undefined, "Inactive", ports);
    expect(result).toEqual({ ok: true });
    expect(saved).toEqual({ profiles: [], orders: [], outbox: [] });
  });
});

describe("changeBillingAddress", () => {
  const input = { ...BILL, country: "United Kingdom" };

  it("replaces billing on the profile and a Scheduled order", () => {
    const { ports, saved } = deps();
    expect(changeBillingAddress(profile(), order("Scheduled"), input, ports)).toEqual({ ok: true });
    expect(saved.profiles[0]?.billingAddress).toEqual(BILL);
    expect(saved.profiles[0]?.shipTo).toEqual(OLD);
    expect(saved.orders[0]?.billingAddress).toEqual(BILL);
    expect(saved.outbox).toEqual(["payment_changed"]);
  });

  it("saves the profile when there is no open order", () => {
    const { ports, saved } = deps();
    expect(changeBillingAddress(profile(), undefined, input, ports)).toEqual({ ok: true });
    expect(saved.profiles[0]?.billingAddress).toEqual(BILL);
    expect(saved.orders).toEqual([]);
  });

  it("keeps a Processing order's billing address", () => {
    const { ports, saved } = deps();
    changeBillingAddress(profile(), order("Processing"), input, ports);
    expect(saved.orders).toEqual([]);
  });

  const cases: [Partial<typeof input>, string][] = [
    [{ line1: "" }, "Enter the first line of your address."],
    [{ city: "" }, "Enter your city."],
    [{ postcode: "" }, "Enter your postcode."],
    [{ country: "France" }, "We deliver to the United Kingdom only."],
  ];
  it.each(cases)("refuses %j", (change, error) => {
    const { ports, saved } = deps();
    expect(changeBillingAddress(profile(), order("Scheduled"), { ...input, ...change }, ports)).toEqual({
      ok: false,
      error,
    });
    expect(saved).toEqual({ profiles: [], orders: [], outbox: [] });
  });
});

describe("token descriptions", () => {
  it("describes a card with a padded month", () => {
    expect(describeToken({ ...VISA, expiryMonth: 1 })).toBe("Visa ending 4242, expires 01/2028");
  });

  it.each([
    [{ method: "PayPal" }, "PayPal", "PayPal"],
    [{ method: "Direct Debit (Sofort)" }, "Direct Debit (Sofort)", "Direct Debit (Sofort)"],
    [{ method: "None" }, "No payment method stored", "None"],
  ] as const)("describes %j", (token, described, observed) => {
    expect(describeToken(token)).toBe(described);
    expect(observeToken(token)).toBe(observed);
  });

  it("observes a card as brand and last 4", () => {
    expect(observeToken(VISA)).toBe("Visa 4242");
  });
});

describe("expiryWarning", () => {
  const card = (month: number, year: number): PaymentToken => ({ ...VISA, expiryMonth: month, expiryYear: year });
  const day = (year: number, month: number, d: number) => ({ year, month, day: d });

  it("starts 30 days before the last day of the expiry month, inclusive", () => {
    expect(expiryWarning(card(1, 2021), "Active", day(2020, 12, 31))).toBe(false);
    expect(expiryWarning(card(1, 2021), "Active", day(2021, 1, 1))).toBe(true);
  });

  it("handles a short month and a year change", () => {
    expect(expiryWarning(card(2, 2021), "Active", day(2021, 1, 28))).toBe(false);
    expect(expiryWarning(card(2, 2021), "Active", day(2021, 1, 29))).toBe(true);
    expect(expiryWarning(card(12, 2020), "Active", day(2020, 11, 30))).toBe(false);
    expect(expiryWarning(card(12, 2020), "Active", day(2020, 12, 1))).toBe(true);
  });

  it("keeps warning after the month ends", () => {
    expect(expiryWarning(card(1, 2021), "Active", day(2021, 3, 1))).toBe(true);
  });

  it("never warns for a later expiry, other methods or an inactive subscription", () => {
    expect(expiryWarning(card(12, 2030), "Active", day(2020, 12, 1))).toBe(false);
    expect(expiryWarning({ method: "PayPal" }, "Active", day(2030, 1, 1))).toBe(false);
    expect(expiryWarning(card(1, 2021), "Paused", day(2021, 1, 1))).toBe(false);
  });
});
