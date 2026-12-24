import { describe, expect, it } from "vitest";
import { equalParts, plannedParts } from "./replan";

const D = ["2027-01-01", "2027-01-31", "2027-03-02"];

describe("agreeing the rest again", () => {
  it("makes equal parts that add up, a month apart", () => {
    expect(equalParts(5500.5, 3, D[0])).toEqual([
      { day: D[0], cents: 183300 },
      { day: D[1], cents: 183300 },
      { day: D[2], cents: 183450 },
    ]);
    expect(equalParts(2, 3, D[0]).reduce((n, p) => n + p.cents, 0)).toBe(200);
  });

  it("works the last part out, so the sum is always right", () => {
    expect(plannedParts(5500, "", D.slice(0, 2), ["1,500", "?"])).toEqual({ parts: [{ day: D[0], cents: 150000 }, { day: D[1], cents: 400000 }], discount: 0 });
    expect(plannedParts(5500, "500", D.slice(0, 1), [""])).toEqual({ parts: [{ day: D[0], cents: 500000 }], discount: 500 });
  });

  it("needs no parts when all is let go", () => {
    expect(plannedParts(5500, "5,500", D, ["", "", ""])).toEqual({ parts: [], discount: 5500 });
  });

  it("does not guess", () => {
    expect(plannedParts(5500, "6000", D.slice(0, 1), [""])).toBeNull();
    expect(plannedParts(5500, "a lot", D.slice(0, 1), [""])).toBeNull();
    expect(plannedParts(5500, "", D.slice(0, 2), ["5500", ""])).toBeNull();
    expect(plannedParts(5500, "", D.slice(0, 2), ["", ""])).toBeNull();
    expect(plannedParts(5500, "", D.slice(0, 2), ["0", ""])).toBeNull();
  });
});
