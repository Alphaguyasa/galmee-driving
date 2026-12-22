import { describe, expect, it } from "vitest";
import { ageOn, birthDate, birthParts } from "./birth-date";

const TODAY = "2026-12-22"; // Tahsas 13, 2019

describe("birth date in the Ethiopian calendar", () => {
  it("turns day, month and year into the Gregorian day and back", () => {
    const iso = birthDate({ day: "13", month: "4", year: "2000" }, TODAY);
    expect(iso).toBe("2007-12-23");
    expect(birthParts(iso)).toEqual({ day: "13", month: "4", year: "2000" });
    expect(birthParts(null)).toEqual({ day: "", month: "", year: "" });
  });

  it("is empty when nothing is filled in, and refused when unfinished or impossible", () => {
    expect(birthDate({ day: "", month: "", year: " " }, TODAY)).toBe("");
    for (const bad of [
      { day: "1", month: "", year: "2000" }, { day: "1", month: "1", year: "" }, { day: "1", month: "1", year: "99" },
      { day: "1", month: "1", year: "1900" }, { day: "14", month: "4", year: "2019" }, { day: "6", month: "13", year: "2000" },
    ]) expect(birthDate(bad, TODAY)).toBeNull();
  });

  it("counts full years on the exam day", () => {
    expect(ageOn("2008-12-28", "2026-12-27")).toBe(17);
    expect(ageOn("2008-12-28", "2026-12-28")).toBe(18);
  });
});
