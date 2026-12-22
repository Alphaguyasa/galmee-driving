import { describe, expect, it } from "vitest";
import { batchExams, canRemind, cellsByExam, missingCount, moveRequirement, type Requirement } from "./exam-readiness";

const req = (id: string, sort: number): Requirement => ({ id, name: id, nameAm: null, nameOm: null, kind: "manual", documentKind: null, computedRule: null, sort, active: true });

describe("exam readiness", () => {
  const rows = [
    { exam_id: "x1", requirement_id: "id", state: "ok", note: null, reason: null },
    { exam_id: "x1", requirement_id: "eye", state: "waived", note: "Office agreed", reason: null },
    { exam_id: "x1", requirement_id: "age", state: "missing", note: null, reason: "no_birth_date" },
    { exam_id: "x2", requirement_id: "id", state: "odd", note: null, reason: null },
  ];
  const cells = cellsByExam(rows);
  const list = [req("id", 10), req("eye", 20), req("age", 30)];

  it("puts the rows by exam and requirement; an unknown state counts as missing", () => {
    expect(cells.get("x1")?.eye).toEqual({ state: "waived", note: "Office agreed", reason: null });
    expect(cells.get("x2")?.id?.state).toBe("missing");
  });

  it("counts what is missing: waived is fine, a requirement without a row is missing", () => {
    expect(missingCount(cells.get("x1"), list)).toBe(1);
    expect(missingCount(cells.get("x2"), list)).toBe(3);
    expect(missingCount(cells.get("x9"), list)).toBeNull();
    expect(missingCount(cells.get("x1"), [])).toBe(0);
  });
});

describe("exam batches", () => {
  it("groups the same day, kind and place, whatever the spelling of the place", () => {
    const x = (id: string, examOn: string, kind: string, place: string | null) => ({ id, examOn, kind, place });
    const batches = batchExams([
      x("1", "2026-12-28", "theory", "Adama office"),
      x("2", "2026-12-28", "practical", "Adama office"),
      x("3", "2026-12-28", "theory", "adama office "),
      x("4", "2026-12-28", "theory", null),
      x("5", "2026-12-30", "theory", "Adama office"),
    ]);
    expect(batches.map((b) => b.exams.map((e) => e.id))).toEqual([["1", "3"], ["2"], ["4"], ["5"]]);
  });
});

describe("reminders", () => {
  const base = { missing: 2, phone: "0911000000", reminded: false, examOn: "2026-12-28" };
  it("go once, to students with a phone and something missing, before the exam", () => {
    expect(canRemind(base, "2026-12-28")).toBe(true);
    for (const no of [{ missing: 0 }, { missing: null }, { phone: null }, { reminded: true }, { examOn: "2026-12-27" }]) {
      expect(canRemind({ ...base, ...no }, "2026-12-28")).toBe(false);
    }
  });
});

describe("requirement order", () => {
  it("saves only the rows that change place", () => {
    const list = [req("a", 10), req("b", 20), req("c", 30)];
    expect(moveRequirement(list, "c", -1)).toEqual([{ id: "c", sort: 20 }, { id: "b", sort: 30 }]);
    expect(moveRequirement([req("a", 10), req("b", 100), req("c", 100)], "c", -1)).toEqual([{ id: "c", sort: 20 }, { id: "b", sort: 30 }]);
  });
  it("does nothing at the ends or for an unknown id", () => {
    const list = [req("a", 10), req("b", 20)];
    expect(moveRequirement(list, "a", -1)).toEqual([]);
    expect(moveRequirement(list, "b", 1)).toEqual([]);
    expect(moveRequirement(list, "z", 1)).toEqual([]);
  });
});
