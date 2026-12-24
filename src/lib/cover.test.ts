import { describe, expect, it } from "vitest";
import { proposeCover, whoIsFree, type CoverLesson } from "./cover";

const l = (id: string, instructor_id: string, from: string, to: string): CoverLesson => ({ id, instructor_id, starts_at: `2026-12-25T${from}:00+03:00`, ends_at: `2026-12-25T${to}:00+03:00` });
// Girma is ill: two lessons, one after the other.
const open = [l("g2", "girma", "09:00", "10:00"), l("g1", "girma", "08:00", "09:00")];
const day = [...open, l("h1", "hana", "08:30", "09:30"), l("b1", "biruk", "10:00", "11:00"), l("b2", "biruk", "14:00", "15:00")];

describe("handing out the lessons of a day", () => {
  it("offers who is free, also right before or after another lesson", () => {
    expect(whoIsFree(open[1], day, ["hana", "biruk"], new Map())).toEqual(["biruk"]);
    expect(whoIsFree(open[0], day, ["hana", "biruk"], new Map())).toEqual(["biruk"]);
    expect(whoIsFree(l("x", "girma", "09:30", "10:00"), day, ["hana", "biruk"], new Map())).toEqual(["hana", "biruk"]);
  });

  it("does not give two lessons at one time to the same person", () => {
    const both = [l("a", "girma", "08:00", "09:00"), l("b", "girma", "08:30", "09:30")];
    const picks = proposeCover(both, both, ["hana", "biruk"]);
    expect(new Set(picks.values()).size).toBe(2);
    expect(proposeCover(both, both, ["hana"])).toEqual(new Map([["a", "hana"]]));
    expect(whoIsFree(both[1], both, ["hana", "biruk"], new Map([["a", "hana"]]))).toEqual(["biruk"]);
  });

  it("goes to who has the fewest lessons", () => {
    const one = [l("a", "girma", "16:00", "17:00")];
    expect(proposeCover(one, [...one, l("h", "hana", "08:00", "09:00"), l("b", "biruk", "08:00", "09:00"), l("b2", "biruk", "09:00", "10:00")], ["biruk", "hana"])).toEqual(new Map([["a", "hana"]]));
  });
});
