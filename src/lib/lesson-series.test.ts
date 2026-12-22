import { describe, expect, it } from "vitest";
import { MAX_SERIES, seriesDays } from "./lesson-series";
import { seriesRef } from "./lesson-series-ref";

describe("seriesDays", () => {
  it("skips Sundays when lessons are every working day", () => {
    // 2026-12-25 is a Friday, the 27th a Sunday.
    expect(seriesDays("2026-12-25", "workdays", 4)).toEqual(["2026-12-25", "2026-12-26", "2026-12-28", "2026-12-29"]);
  });
  it("keeps the first day as chosen, also a Sunday", () => {
    expect(seriesDays("2026-12-27", "workdays", 2)).toEqual(["2026-12-27", "2026-12-28"]);
  });
  it("repeats every second day and weekly, across the year", () => {
    expect(seriesDays("2026-12-30", "second", 3)).toEqual(["2026-12-30", "2027-01-01", "2027-01-03"]);
    expect(seriesDays("2026-12-30", "weekly", 2)).toEqual(["2026-12-30", "2027-01-06"]);
  });
  it("never plans more than the cap, and one lesson is one day", () => {
    expect(seriesDays("2026-12-30", "weekly", 1)).toHaveLength(1);
    expect(seriesDays("2026-12-30", "weekly", 500)).toHaveLength(MAX_SERIES);
  });
});

describe("seriesRef", () => {
  const form = "c8dbf927-7eec-4b16-b35a-607467138bf8";
  it("is the same every time, different per lesson, and a valid id", () => {
    expect(seriesRef(form, 0)).toBe(form);
    expect(seriesRef(form, 3)).toBe(seriesRef(form, 3));
    expect(new Set([0, 1, 2, 3].map((i) => seriesRef(form, i))).size).toBe(4);
    expect(seriesRef(form, 1)).toMatch(/^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-8[0-9a-f]{3}-[0-9a-f]{12}$/);
  });
});
