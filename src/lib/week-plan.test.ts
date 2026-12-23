import { describe, expect, it } from "vitest";
import { weekPlan, weekStart } from "./week-plan";

const people = [{ id: "a", name: "Abel", active: true }, { id: "b", name: "Biruk", active: true }, { id: "c", name: "Chala", active: false }, { id: "d", name: "Dawit", active: false }];

describe("weekStart", () => {
  it("is the Monday, also for a Monday and a Sunday", () => {
    expect(["2026-12-21", "2026-12-23", "2026-12-27"].map(weekStart)).toEqual(["2026-12-21", "2026-12-21", "2026-12-21"]);
  });
});

describe("weekPlan", () => {
  const plan = weekPlan("2026-12-21", [
    { instructor_id: "a", starts_at: "2026-12-21T05:00:00Z", status: "attended" },
    { instructor_id: "a", starts_at: "2026-12-21T07:00:00Z", status: "missed" },
    { instructor_id: "a", starts_at: "2026-12-21T09:00:00Z", status: "cancelled" },
    // 22:30 in UTC is already Tuesday in Addis Ababa.
    { instructor_id: "a", starts_at: "2026-12-21T22:30:00Z", status: "scheduled" },
    { instructor_id: "c", starts_at: "2026-12-26T06:00:00Z", status: "scheduled" },
    { instructor_id: "a", starts_at: "2026-12-28T06:00:00Z", status: "scheduled" },
  ], people);
  it("counts each day in Addis time and leaves cancelled lessons out", () => {
    expect(plan.rows[0].days.map((d) => d.total)).toEqual([2, 1, 0, 0, 0, 0, 0]);
    expect(plan.rows[0].days[0]).toEqual({ total: 2, attended: 1, missed: 1 });
    expect(plan.perDay).toEqual([2, 1, 0, 0, 0, 1, 0]);
  });
  it("keeps free instructors, and those switched off only while they still have lessons", () => {
    expect(plan.rows.map((r) => [r.name, r.total])).toEqual([["Abel", 3], ["Biruk", 0], ["Chala", 1]]);
  });
});
