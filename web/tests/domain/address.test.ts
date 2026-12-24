import { describe, expect, it } from "vitest";
import { sameAddress } from "../../app/domain/address";

const HOME = { line1: "1 Example Street", line2: "", city: "London", postcode: "SW1A 1AA" };

describe("same address", () => {
  it("is true for equal fields", () => {
    expect(sameAddress(HOME, { ...HOME })).toBe(true);
  });

  it.each(["line1", "line2", "city", "postcode"] as const)("is false when %s differs", (field) => {
    expect(sameAddress(HOME, { ...HOME, [field]: "other" })).toBe(false);
  });
});
