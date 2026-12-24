import { describe, expect, it } from "vitest";
import { changeAddress, lookupAddress, type AddressInput } from "../../app/domain/change-address";
import type { PostcodeDirectory } from "../../app/domain/ports";
import type { CustomerProfile, DeliveryOrder } from "../../app/domain/types";

const OLD = { line1: "1 Example Street", line2: "", city: "London", postcode: "SW1A 1AA" };
const NEW = { line1: "22 New Road", line2: "Flat 2", city: "Leeds", postcode: "LS1 4AP" };
const TOKEN = { brand: "Visa" as const, last4: "1111", expiryMonth: 12, expiryYear: 2030 };
const INPUT: AddressInput = { ...NEW, country: "United Kingdom", phone: "07700900999" };

function profile(): CustomerProfile {
  return {
    customerId: "cust-amber",
    fullName: "Amber Buyer",
    phone: "07700900123",
    shipTo: OLD,
    billingAddress: OLD,
    token: TOKEN,
  };
}

function order(status: DeliveryOrder["status"]): DeliveryOrder {
  return { status, shipTo: OLD, phone: "07700900123", billingAddress: OLD, token: TOKEN } as DeliveryOrder;
}

function deps() {
  const saved = { profiles: [] as CustomerProfile[], orders: [] as DeliveryOrder[], outbox: [] as string[] };
  return {
    saved,
    ports: {
      profiles: { save: (p: CustomerProfile) => saved.profiles.push(p), find: () => undefined },
      deliveries: { save: (o: DeliveryOrder) => saved.orders.push(o) },
      outbox: { append: (n: string) => saved.outbox.push(n), names: () => saved.outbox },
    },
  };
}

describe("changeAddress validation", () => {
  const cases: [string, Partial<AddressInput>, string][] = [
    ["line 1", { line1: " " }, "Enter the first line of your address."],
    ["city", { city: "" }, "Enter your city."],
    ["postcode", { postcode: "" }, "Enter your postcode."],
    ["phone", { phone: "" }, "Enter your phone number."],
    ["country", { country: "France" }, "We deliver to the United Kingdom only."],
  ];
  it.each(cases)("rejects a blank or foreign %s and saves nothing", (_name, change, error) => {
    const { ports, saved } = deps();
    const result = changeAddress(profile(), order("Scheduled"), { ...INPUT, ...change }, ports);
    expect(result).toEqual({ ok: false, error });
    expect(saved).toEqual({ profiles: [], orders: [], outbox: [] });
  });

  it("reports line 1 before the postcode", () => {
    const result = changeAddress(profile(), undefined, { ...INPUT, line1: "", postcode: "" }, deps().ports);
    expect(result).toEqual({ ok: false, error: "Enter the first line of your address." });
  });

  it("reports the postcode before the phone", () => {
    const result = changeAddress(profile(), undefined, { ...INPUT, postcode: "", phone: "" }, deps().ports);
    expect(result).toEqual({ ok: false, error: "Enter your postcode." });
  });

  it("reports the phone before the country", () => {
    const result = changeAddress(profile(), undefined, { ...INPUT, phone: "", country: "France" }, deps().ports);
    expect(result).toEqual({ ok: false, error: "Enter your phone number." });
  });

  it("accepts the country in any case with padding", () => {
    const result = changeAddress(profile(), undefined, { ...INPUT, country: " united kingdom " }, deps().ports);
    expect(result.ok).toBe(true);
  });
});

describe("changeAddress saving", () => {
  it("replaces ship-to and phone on the profile and a Scheduled order", () => {
    const { ports, saved } = deps();
    const result = changeAddress(profile(), order("Scheduled"), INPUT, ports);
    expect(result).toEqual({ ok: true });
    expect(saved.profiles).toEqual([{ ...profile(), shipTo: NEW, phone: "07700900999" }]);
    expect(saved.orders).toEqual([{ ...order("Scheduled"), shipTo: NEW, phone: "07700900999" }]);
    expect(saved.outbox).toEqual(["address_changed"]);
  });

  it.each(["Processing", "Dispatched"] as const)("leaves a %s order untouched", (status) => {
    const { ports, saved } = deps();
    changeAddress(profile(), order(status), INPUT, ports);
    expect(saved.orders).toEqual([]);
    expect(saved.profiles).toHaveLength(1);
  });

  it("saves the profile when there is no open order", () => {
    const { ports, saved } = deps();
    changeAddress(profile(), undefined, INPUT, ports);
    expect(saved.orders).toEqual([]);
    expect(saved.outbox).toEqual(["address_changed"]);
  });
});

describe("lookupAddress", () => {
  const found = { line1: "16 Ravensdale Road", line2: "", city: "London", postcode: "N5 3TW" };
  const seen: string[] = [];
  const directory: PostcodeDirectory = {
    find: (key) => {
      seen.push(key);
      return key === "N53TW" ? found : undefined;
    },
  };

  it("normalises case and spacing before asking the directory", () => {
    expect(lookupAddress(directory, " n5  3tw ")).toEqual({ ok: true, address: found });
    expect(seen).toContain("N53TW");
  });

  it("reports a miss", () => {
    expect(lookupAddress(directory, "ZZ9 9ZZ")).toEqual({
      ok: false,
      error: "We could not find that postcode. Enter the address by hand.",
    });
  });

  it("asks for a postcode when blank", () => {
    expect(lookupAddress(directory, "  ")).toEqual({ ok: false, error: "Enter your postcode." });
  });
});
