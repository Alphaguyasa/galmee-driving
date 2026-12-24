/** Who should be sitting an exam and has no date: failed and never booked again, or all lessons done and never sent. */
export type SatExam = { enrollment_id: string; kind: string; exam_on: string; result: string };
export type Retake = { student: string; kind: string; failedOn: string; times: number };

/** For each student and kind: the last word is "failed", nothing is booked and nothing was passed. Longest ago first. */
export function retakesWaiting(exams: readonly SatExam[]): Retake[] {
  const by = new Map<string, SatExam[]>();
  for (const x of exams) if (x.result !== "cancelled") by.set(`${x.enrollment_id}|${x.kind}`, [...(by.get(`${x.enrollment_id}|${x.kind}`) ?? []), x]);
  return [...by.values()]
    .filter((list) => list.every((x) => x.result === "failed"))
    .map((list) => ({ student: list[0].enrollment_id, kind: list[0].kind, failedOn: list.map((x) => x.exam_on).sort().at(-1)!, times: list.length }))
    .sort((a, b) => a.failedOn.localeCompare(b.failedOn));
}

/** Students through with their lessons who never had a practical exam, not even a date. */
export function neverSent<S extends { id: string; lessons_attended: number; lessons_total: number }>(students: readonly S[], exams: readonly SatExam[]): S[] {
  const sent = new Set(exams.filter((x) => x.kind === "practical" && x.result !== "cancelled").map((x) => x.enrollment_id));
  return students.filter((s) => s.lessons_total > 0 && s.lessons_attended >= s.lessons_total && !sent.has(s.id));
}
