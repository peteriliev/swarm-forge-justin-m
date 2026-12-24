import { describe, expect, it } from "vitest";
import { tokeniseCard } from "../../app/domain/card";

const RESET = new Date("2020-12-01T00:00:00.000Z");
const VISA = "4242424242424242";

describe("card token", () => {
  it("tokenises a Visa card and stores no PAN", () => {
    const result = tokeniseCard(
      { pan: VISA, expiryMonth: "12", expiryYear: "2028" },
      RESET,
    );
    expect(result.ok).toBe(true);
    if (!result.ok) {
      return;
    }
    expect(result.token.brand).toBe("Visa");
    expect(result.token.last4).toBe("4242");
    expect("pan" in result.token).toBe(false);
    expect(JSON.stringify(result.token)).not.toContain(VISA);
  });

  it("ignores spaces in the card number", () => {
    const result = tokeniseCard(
      { pan: "4242 4242 4242 4242", expiryMonth: "12", expiryYear: "2028" },
      RESET,
    );
    expect(result.ok).toBe(true);
    if (!result.ok) {
      return;
    }
    expect(result.token.last4).toBe("4242");
  });

  it("rejects 1234", () => {
    const result = tokeniseCard(
      { pan: "1234", expiryMonth: "12", expiryYear: "2028" },
      RESET,
    );
    expect(result.ok).toBe(false);
  });

  it("rejects a failed Luhn number", () => {
    const result = tokeniseCard(
      { pan: "4242424242424243", expiryMonth: "12", expiryYear: "2028" },
      RESET,
    );
    expect(result.ok).toBe(false);
  });

  it("rejects an expiry before the London month and accepts the current month", () => {
    const early = tokeniseCard(
      { pan: VISA, expiryMonth: "11", expiryYear: "2020" },
      RESET,
    );
    const current = tokeniseCard(
      { pan: VISA, expiryMonth: "12", expiryYear: "2020" },
      RESET,
    );
    expect(early.ok).toBe(false);
    expect(current.ok).toBe(true);
  });
});

describe("American Express length", () => {
  const input = (pan: string) => ({ pan, expiryMonth: "12", expiryYear: "2028" });

  it("accepts a 15-digit American Express number", () => {
    const result = tokeniseCard(input("378282246310005"), RESET);
    expect(result.ok && result.token.brand).toBe("American Express");
    expect(result.ok && result.token.last4).toBe("0005");
  });

  it.each(["424242424242424", "555555555555558"])("rejects the 15-digit non-Amex number %s", (pan) => {
    expect(tokeniseCard(input(pan), RESET).ok).toBe(false);
  });

  it("rejects a 16-digit number starting 37", () => {
    expect(tokeniseCard(input("3782822463100052"), RESET).ok).toBe(false);
  });
});

describe("Mastercard prefix range", () => {
  const input = (pan: string) => ({ pan, expiryMonth: "12", expiryYear: "2028" });

  it.each(["5100000000000008", "5500000000000004"])("accepts the edge prefix in %s", (pan) => {
    const result = tokeniseCard(input(pan), RESET);
    expect(result.ok && result.token.brand).toBe("Mastercard");
  });

  it.each(["5000000000000009", "5600000000000003"])("rejects the prefix just outside in %s", (pan) => {
    expect(tokeniseCard(input(pan), RESET).ok).toBe(false);
  });
});
