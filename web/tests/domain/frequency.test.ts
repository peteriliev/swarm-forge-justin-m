import { describe, expect, it } from "vitest";
import { parseFrequency } from "../../app/domain/frequency";

describe("frequency", () => {
  it("reads the two known cadences", () => {
    expect(parseFrequency("monthly")).toBe("monthly");
    expect(parseFrequency("biweekly")).toBe("biweekly");
  });

  it("rejects anything else", () => {
    expect(parseFrequency("weekly")).toBeUndefined();
    expect(parseFrequency("")).toBeUndefined();
    expect(parseFrequency("Monthly")).toBeUndefined();
  });
});
