import { describe, expect, it } from "vitest";
import { formatGbp, formatShipping } from "../../app/server/format.server";

describe("GBP formatter", () => {
  it("formats pounds, a unicode minus, and free shipping", () => {
    expect(formatGbp(9_900)).toBe("£99.00");
    expect(formatGbp(-500)).toBe("\u2212£5.00");
    expect(formatShipping(0)).toBe("Free");
  });
});
