import { expect, it } from "vitest";
import { longestWaiting } from "./idle-students";

it("puts whoever has waited longest first, from the last lesson or the day of registration", () => {
  const students = [
    { id: "a", start_on: "2026-10-01" },
    { id: "b", start_on: "2026-11-20" },
    { id: "c", start_on: "2026-09-15" },
  ];
  const attended = [
    { enrollment_id: "a", starts_at: "2026-12-01T06:00:00+00:00" },
    { enrollment_id: "a", starts_at: "2026-12-10T06:00:00+00:00" },
    { enrollment_id: "c", starts_at: "2026-11-01T06:00:00+00:00" },
  ];
  expect(longestWaiting(students, attended).map((s) => [s.id, s.last_lesson_at])).toEqual([
    ["c", "2026-11-01T06:00:00+00:00"],
    ["b", null],
    ["a", "2026-12-10T06:00:00+00:00"],
  ]);
});
