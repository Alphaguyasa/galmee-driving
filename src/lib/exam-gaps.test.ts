import { describe, expect, it } from "vitest";
import { neverSent, retakesWaiting, type SatExam } from "./exam-gaps";

const x = (enrollment_id: string, kind: string, exam_on: string, result: string): SatExam => ({ enrollment_id, kind, exam_on, result });

describe("exams nobody booked", () => {
  it("names who failed and has no new date, longest ago first", () => {
    expect(
      retakesWaiting([
        x("a", "practical", "2026-12-01", "failed"),
        x("a", "practical", "2026-11-01", "failed"),
        x("a", "theory", "2026-10-01", "passed"),
        x("b", "theory", "2026-11-20", "failed"),
        x("b", "theory", "2026-12-20", "cancelled"),
        x("c", "theory", "2026-11-20", "failed"),
        x("c", "theory", "2026-12-28", "pending"),
        x("d", "practical", "2026-11-20", "failed"),
        x("d", "practical", "2026-12-20", "passed"),
      ]),
    ).toEqual([
      { student: "b", kind: "theory", failedOn: "2026-11-20", times: 1 },
      { student: "a", kind: "practical", failedOn: "2026-12-01", times: 2 },
    ]);
  });

  it("names who has done all lessons and was never sent", () => {
    const s = (id: string, lessons_attended: number, lessons_total = 20) => ({ id, lessons_attended, lessons_total });
    const exams = [x("a", "practical", "2026-12-28", "pending"), x("b", "practical", "2026-12-01", "failed"), x("c", "theory", "2026-12-01", "passed"), x("d", "practical", "2026-12-01", "cancelled")];
    expect(neverSent([s("a", 20), s("b", 20), s("c", 20), s("d", 21), s("e", 19), s("f", 0, 0)], exams).map((r) => r.id)).toEqual(["c", "d"]);
  });
});
