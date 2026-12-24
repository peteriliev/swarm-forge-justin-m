import { describe, expect, it } from "vitest";
import { cutoffInstant, deliveryWindow, followingWindow, nextWindow, offeredStart, openWindow } from "../../app/domain/offer";

const FIRST_DECEMBER = new Date("2020-12-01T00:00:00.000Z");
const TWENTY_FIFTH_DECEMBER = new Date("2020-12-25T00:00:00.000Z");
const TWENTY_SIXTH_DECEMBER = new Date("2020-12-26T12:00:00.000Z");
const JANUARY_START = { year: 2021, month: 1, day: 1 };
const FEBRUARY_START = { year: 2021, month: 2, day: 1 };

describe("offered start", () => {
  it("offers 1 Jan 2021 on 1 Dec 2020", () => {
    expect(offeredStart(FIRST_DECEMBER)).toEqual(JANUARY_START);
  });

  it("offers 1 Jan 2021 on 25 Dec 2020, exactly seven days before that start", () => {
    expect(offeredStart(TWENTY_FIFTH_DECEMBER)).toEqual(JANUARY_START);
  });

  it("offers 1 Feb 2021 on 26 Dec 2020", () => {
    expect(offeredStart(TWENTY_SIXTH_DECEMBER)).toEqual(FEBRUARY_START);
  });

  it("opens a four-day window and a cut-off seven days earlier", () => {
    expect(deliveryWindow(FIRST_DECEMBER)).toEqual({
      start: JANUARY_START,
      end: { year: 2021, month: 1, day: 4 },
      cutoff: { year: 2020, month: 12, day: 25 },
    });
    expect(deliveryWindow(TWENTY_SIXTH_DECEMBER).end).toEqual({
      year: 2021,
      month: 2,
      day: 4,
    });
  });
});

describe("cut-off instant", () => {
  it("is 25 Jul 2021 at 00:00 Europe/London for a 1 Aug 2021 window", () => {
    const instant = cutoffInstant({ year: 2021, month: 8, day: 1 });
    expect(instant.toISOString()).toBe("2021-07-24T23:00:00.000Z");
  });
});

describe("following window", () => {
  it("starts fourteen days after the first window with the same length and lead", () => {
    expect(followingWindow(deliveryWindow(FIRST_DECEMBER))).toEqual({
      start: { year: 2021, month: 1, day: 15 },
      end: { year: 2021, month: 1, day: 18 },
      cutoff: { year: 2021, month: 1, day: 8 },
    });
  });

  it("adds fourteen calendar days to a February start", () => {
    const window = deliveryWindow(new Date("2021-01-20T00:00:00.000Z"));
    expect(followingWindow(window).start).toEqual({ year: 2021, month: 2, day: 15 });
  });
});

describe("next window", () => {
  const first = deliveryWindow(FIRST_DECEMBER);

  it("is the first of the next month for a monthly order", () => {
    expect(nextWindow(first, "monthly")).toEqual({
      start: { year: 2021, month: 2, day: 1 },
      end: { year: 2021, month: 2, day: 4 },
      cutoff: { year: 2021, month: 1, day: 25 },
    });
  });

  it("rolls over the year for a December start", () => {
    const december = { ...first, start: { year: 2021, month: 12, day: 1 } };
    expect(nextWindow(december, "monthly").start).toEqual({ year: 2022, month: 1, day: 1 });
  });

  it("is fourteen days later for a bi-weekly order", () => {
    expect(nextWindow(first, "biweekly")).toEqual(followingWindow(first));
  });
});

describe("next window keeps the day of the month", () => {
  const tenth = {
    start: { year: 2021, month: 1, day: 10 },
    end: { year: 2021, month: 1, day: 13 },
    cutoff: { year: 2021, month: 1, day: 3 },
  };

  it("repeats the same day next month", () => {
    expect(nextWindow(tenth, "monthly")).toEqual({
      start: { year: 2021, month: 2, day: 10 },
      end: { year: 2021, month: 2, day: 13 },
      cutoff: { year: 2021, month: 2, day: 3 },
    });
  });

  it("rolls over the year on the same day", () => {
    const december = { ...tenth, start: { year: 2021, month: 12, day: 28 } };
    expect(nextWindow(december, "monthly").start).toEqual({ year: 2022, month: 1, day: 28 });
  });
});

describe("open window", () => {
  it("is the offered window while its cut-off is still ahead", () => {
    expect(openWindow(new Date("2020-12-24T23:59:00.000Z"))).toEqual(deliveryWindow(FIRST_DECEMBER));
    expect(openWindow(FIRST_DECEMBER).start).toEqual(JANUARY_START);
  });

  it("moves to the next month once the cut-off is not ahead", () => {
    expect(openWindow(TWENTY_FIFTH_DECEMBER).start).toEqual(FEBRUARY_START);
    expect(openWindow(new Date("2020-12-25T00:01:00.000Z")).cutoff).toEqual({ year: 2021, month: 1, day: 25 });
  });
});
