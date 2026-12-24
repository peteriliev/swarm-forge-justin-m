import { describe, expect, it } from "vitest";
import { sameAddress, shipToSummary } from "../../app/domain/address";

const HOME = { line1: "1 Example Street", line2: "", city: "London", postcode: "SW1A 1AA" };

describe("same address", () => {
  it("is true for equal fields", () => {
    expect(sameAddress(HOME, { ...HOME })).toBe(true);
  });

  it.each(["line1", "line2", "city", "postcode"] as const)("is false when %s differs", (field) => {
    expect(sameAddress(HOME, { ...HOME, [field]: "other" })).toBe(false);
  });
});

describe("ship-to summary", () => {
  it("joins line 1 and city without the postcode", () => {
    expect(shipToSummary(HOME)).toBe("1 Example Street, London");
  });

  it("puts line 2 between them when set", () => {
    expect(shipToSummary({ ...HOME, line2: "Flat 2" })).toBe("1 Example Street, Flat 2, London");
  });
});
