import { describe, expect, it } from "vitest";
import { amberEstimate } from "../../app/domain/estimate";

describe("Amber estimate", () => {
  it("prices two cartons as 10000, 500, 9500, 400, 0, 9900 pence", () => {
    expect(amberEstimate()).toEqual({
      standardPence: 10_000,
      commitmentPence: 500,
      subtotalPence: 9_500,
      taxPence: 400,
      shippingPence: 0,
      totalPence: 9_900,
    });
  });
});
