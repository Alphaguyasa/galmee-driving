import { describe, expect, it } from "vitest";
import { freeTimes } from "./free-times";

const day = "2026-12-24";
const at = (from: string, to: string) => ({ starts_at: `${day}T${from}:00+03:00`, ends_at: `${day}T${to}:00+03:00` });

describe("freeTimes", () => {
  it("offers every half hour that leaves room for the whole lesson", () => {
    const free = freeTimes(day, 60, [], 0);
    expect(free[0]).toBe("06:00");
    expect(free.at(-1)).toBe("18:00");
    expect(free).toHaveLength(25);
  });
  it("leaves out what overlaps a lesson of the instructor or the car, but not what only touches it", () => {
    const free = freeTimes(day, 60, [at("08:00", "09:00"), at("08:30", "10:00")], 0);
    expect(free).toContain("07:00");
    expect(free).not.toContain("07:30");
    expect(free).not.toContain("09:30");
    expect(free).toContain("10:00");
  });
  it("leaves out times that are past", () => {
    expect(freeTimes(day, 60, [], Date.parse(`${day}T17:10:00+03:00`))).toEqual(["17:30", "18:00"]);
  });
});
