import { describe, expect, it } from "vitest";
import { flavourBySku, flavoursOfTypes, listPrice } from "../../app/domain/flavours";
import {
  cartonsText,
  countText,
  defaultQuantities,
  mixEstimate,
  mixLines,
  normalizeTypes,
  parseQuantity,
  pruneQuantities,
  totalCartons,
  validateMix,
  validateTotal,
  validateTypes,
} from "../../app/domain/mix";

const NO_TYPE = "Select at least one product type.";
const EMPTY_TYPE = "Choose at least one carton for each product type you select.";
const LIMITS = "A minimum of 2 cartons and a maximum of 5 cartons apply to the whole order.";
const BIWEEKLY = "Every 2 weeks orders must be exactly 2 cartons.";
const WIREFRAME = { "heets-amber": 2, "heets-yellow": 1, "veev-classic-auburn": 2 };

describe("flavours", () => {
  it("lists HEETS flavours then VEEV flavours for the selected types", () => {
    expect(flavoursOfTypes(["HEETS"]).map((item) => item.label)).toEqual([
      "Amber",
      "Yellow",
      "Turquoise",
    ]);
    expect(flavoursOfTypes(["VEEV"]).map((item) => item.label)).toEqual(["Classic Auburn"]);
    expect(flavoursOfTypes(["HEETS", "VEEV"])).toHaveLength(4);
    expect(flavoursOfTypes([])).toEqual([]);
  });

  it("finds a flavour by sku", () => {
    expect(flavourBySku("veev-classic-auburn")?.label).toBe("Classic Auburn");
    expect(flavourBySku("nope")).toBeUndefined();
  });
});

describe("list price", () => {
  it("prices known flavours and charges nothing for an unknown sku", () => {
    expect(listPrice("veev-classic-auburn")).toEqual({ rspPence: 2_000, commitmentPence: 1_800 });
    expect(listPrice("mystery")).toEqual({ rspPence: 0, commitmentPence: 0 });
  });
});

describe("types", () => {
  it("requires at least one type", () => {
    expect(validateTypes([])).toBe(NO_TYPE);
    expect(validateTypes(["HEETS"])).toBeUndefined();
    expect(validateTypes(["HEETS", "VEEV"])).toBeUndefined();
  });

  it("keeps only the known types", () => {
    expect(validateTypes(["Other"])).toBe(NO_TYPE);
  });
});

describe("posted types", () => {
  it("keeps known types in display order and drops the rest", () => {
    expect(normalizeTypes(["VEEV", "HEETS"])).toEqual(["HEETS", "VEEV"]);
    expect(normalizeTypes(["Other", "VEEV"])).toEqual(["VEEV"]);
    expect(normalizeTypes([])).toEqual([]);
  });
});

describe("mix validation", () => {
  it("asks for a carton in every selected type", () => {
    expect(validateMix(["HEETS", "VEEV"], { "heets-amber": 2 }, "monthly")).toBe(EMPTY_TYPE);
    expect(validateMix(["HEETS"], { "heets-amber": 0 }, "monthly")).toBe(EMPTY_TYPE);
  });

  it("checks the order total after the per-type rule", () => {
    expect(validateMix(["HEETS"], { "heets-amber": 1 }, "monthly")).toBe(LIMITS);
    expect(validateMix(["HEETS"], { "heets-amber": 6 }, "monthly")).toBe(LIMITS);
    expect(validateMix(["HEETS", "VEEV"], { "heets-amber": 6 }, "monthly")).toBe(EMPTY_TYPE);
  });

  it("accepts 2 and 5 cartons", () => {
    expect(validateMix(["HEETS"], { "heets-amber": 2 }, "monthly")).toBeUndefined();
    expect(validateMix(["HEETS"], { "heets-amber": 5 }, "monthly")).toBeUndefined();
    expect(validateMix(["HEETS", "VEEV"], WIREFRAME, "monthly")).toBeUndefined();
  });

  it("counts a mix of flavours of one type", () => {
    expect(validateMix(["HEETS"], { "heets-amber": 1, "heets-yellow": 1 }, "monthly")).toBeUndefined();
  });
});

describe("every 2 weeks", () => {
  it("requires exactly 2 cartons", () => {
    expect(validateMix(["HEETS"], { "heets-amber": 1 }, "biweekly")).toBe(BIWEEKLY);
    expect(validateMix(["HEETS"], { "heets-amber": 3 }, "biweekly")).toBe(BIWEEKLY);
    expect(validateMix(["HEETS"], { "heets-amber": 2 }, "biweekly")).toBeUndefined();
  });

  it("still asks for a carton in every selected type first", () => {
    expect(validateMix(["HEETS", "VEEV"], { "heets-amber": 2 }, "biweekly")).toBe(EMPTY_TYPE);
  });

  it("checks only the total", () => {
    expect(validateTotal("biweekly", { "heets-amber": 1 })).toBe(BIWEEKLY);
    expect(validateTotal("biweekly", { "heets-amber": 2 })).toBeUndefined();
    expect(validateTotal("monthly", { "heets-amber": 1 })).toBe(LIMITS);
    expect(validateTotal("monthly", { "heets-amber": 5 })).toBeUndefined();
  });

  it("words the running count for each cadence", () => {
    expect(countText(2, "biweekly")).toBe("2 / 2 cartons");
    expect(countText(3, "monthly")).toBe("3 / 5 cartons max");
  });
});

describe("mix pricing", () => {
  it("estimates the wireframe mix", () => {
    expect(mixEstimate(WIREFRAME, listPrice)).toEqual({
      standardPence: 19_000,
      commitmentPence: 1_150,
      subtotalPence: 17_850,
      taxPence: 400,
      shippingPence: 0,
      totalPence: 18_250,
    });
  });

  it("ignores a sku that is not a flavour", () => {
    expect(mixEstimate({ "heets-amber": 2, mystery: 3 }, listPrice)).toEqual(mixEstimate({ "heets-amber": 2 }, listPrice));
  });

  it("prices Turquoise at the HEETS prices", () => {
    const estimate = mixEstimate({ "heets-turquoise": 2 }, listPrice);
    expect(estimate.standardPence).toBe(10_000);
    expect(estimate.totalPence).toBe(9_900);
  });

  it("lists ordered flavours then one cleaning sticks line", () => {
    expect(mixLines(WIREFRAME, listPrice)).toEqual([
      { sku: "heets-amber", quantity: 2, unitPence: 4_750 },
      { sku: "heets-yellow", quantity: 1, unitPence: 4_750 },
      { sku: "veev-classic-auburn", quantity: 2, unitPence: 1_800 },
      { sku: "iqos-cleaning-sticks", quantity: 1, unitPence: 0 },
    ]);
  });

  it("leaves out flavours with no cartons", () => {
    expect(mixLines({ "heets-amber": 2, "heets-yellow": 0 }, listPrice).map((line) => line.sku)).toEqual([
      "heets-amber",
      "iqos-cleaning-sticks",
    ]);
  });
});

describe("mix at a changed price", () => {
  const cheaper = (sku: string) => ({ ...listPrice(sku), commitmentPence: 4_500 });

  it("estimates from the supplied prices", () => {
    const estimate = mixEstimate({ "heets-amber": 2 }, cheaper);
    expect(estimate.standardPence).toBe(10_000);
    expect(estimate.subtotalPence).toBe(9_000);
    expect(estimate.totalPence).toBe(9_400);
  });

  it("uses the supplied commitment as the line price", () => {
    expect(mixLines({ "heets-amber": 2 }, cheaper)[0]?.unitPence).toBe(4_500);
  });
});

describe("quantities", () => {
  it("defaults to Amber x2", () => {
    expect(defaultQuantities()).toEqual({ "heets-amber": 2 });
  });

  it("totals paid cartons", () => {
    expect(totalCartons(WIREFRAME)).toBe(5);
    expect(totalCartons({})).toBe(0);
  });

  it("drops flavours of types that are off", () => {
    expect(pruneQuantities(["HEETS"], WIREFRAME)).toEqual({
      "heets-amber": 2,
      "heets-yellow": 1,
    });
    expect(pruneQuantities(["VEEV"], WIREFRAME)).toEqual({ "veev-classic-auburn": 2 });
  });

  it("reads whole non-negative numbers and treats the rest as zero", () => {
    expect(parseQuantity("3")).toBe(3);
    expect(parseQuantity("0")).toBe(0);
    expect(parseQuantity("-1")).toBe(0);
    expect(parseQuantity("1.5")).toBe(0);
    expect(parseQuantity("abc")).toBe(0);
    expect(parseQuantity("")).toBe(0);
  });

  it("words the count in the singular for one", () => {
    expect(cartonsText(1)).toBe("1 carton");
    expect(cartonsText(2)).toBe("2 cartons");
    expect(cartonsText(0)).toBe("0 cartons");
  });
});
