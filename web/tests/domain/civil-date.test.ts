import { describe, expect, it } from "vitest";
import { daysBetween, parseCivilDate } from "../../app/domain/civil-date";

describe("parse a civil date", () => {
  it("reads yyyy-mm-dd", () => {
    expect(parseCivilDate("2021-01-08")).toEqual({ year: 2021, month: 1, day: 8 });
    expect(parseCivilDate("2020-12-25")).toEqual({ year: 2020, month: 12, day: 25 });
  });

  it.each(["", "2021-1-8", "08/01/2021", "2021-01-08 ", "2021-13-01", "2021-02-30", "2021-00-10", "2021-01-00", "abcd-ef-gh"])(
    "rejects %j",
    (text) => {
      expect(parseCivilDate(text)).toBeUndefined();
    },
  );

  it("accepts a leap day only in a leap year", () => {
    expect(parseCivilDate("2024-02-29")).toEqual({ year: 2024, month: 2, day: 29 });
    expect(parseCivilDate("2023-02-29")).toBeUndefined();
  });
});

describe("days between", () => {
  const first = { year: 2021, month: 1, day: 1 };

  it("counts signed calendar days", () => {
    expect(daysBetween(first, { year: 2021, month: 1, day: 8 })).toBe(7);
    expect(daysBetween(first, { year: 2020, month: 12, day: 25 })).toBe(-7);
    expect(daysBetween(first, first)).toBe(0);
  });

  it("is not thrown off by the clocks changing", () => {
    expect(daysBetween({ year: 2021, month: 3, day: 27 }, { year: 2021, month: 3, day: 29 })).toBe(2);
  });
});
