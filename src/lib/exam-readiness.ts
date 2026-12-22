import type { ExamCheckState } from "@/lib/galmee/exam-pack";
import type { DocumentKind } from "@/server/validation";

export type RequirementKind = "document" | "computed" | "manual";
export type ComputedRule = "balance_zero" | "age_18";
export type Requirement = {
  id: string;
  name: string;
  nameAm: string | null;
  nameOm: string | null;
  kind: RequirementKind;
  documentKind: DocumentKind | null;
  computedRule: ComputedRule | null;
  sort: number;
  active: boolean;
};

export type ReadinessCell = { state: ExamCheckState; note: string | null; reason: string | null };
/** Readiness of one student for one exam, by requirement id. */
export type Cells = Record<string, ReadinessCell | undefined>;

type ReadinessRow = { exam_id: string; requirement_id: string; state: string; note: string | null; reason: string | null };

const STATES: readonly string[] = ["ok", "missing", "waived"];

/** Rows of `dr_exam_readiness`, by exam and then requirement. */
export function cellsByExam(rows: readonly ReadinessRow[]): Map<string, Cells> {
  const exams = new Map<string, Cells>();
  for (const r of rows) {
    const cells = exams.get(r.exam_id) ?? {};
    cells[r.requirement_id] = { state: STATES.includes(r.state) ? (r.state as ExamCheckState) : "missing", note: r.note, reason: r.reason };
    exams.set(r.exam_id, cells);
  }
  return exams;
}

/** How many of the active requirements are still missing; null when readiness is not known. */
export function missingCount(cells: Cells | undefined, requirements: readonly Pick<Requirement, "id">[]): number | null {
  if (!cells) return null;
  return requirements.filter((r) => (cells[r.id]?.state ?? "missing") === "missing").length;
}

export type BatchExam = { id: string; kind: string; examOn: string; place: string | null };
export type ExamBatch<X extends BatchExam> = { key: string; kind: string; examOn: string; place: string | null; exams: X[] };

const placeKey = (place: string | null) => (place ?? "").trim().toLowerCase();

/** Exams on the same day, of the same kind and at the same place go to the office together. Keeps the order given. */
export function batchExams<X extends BatchExam>(exams: readonly X[]): ExamBatch<X>[] {
  const batches = new Map<string, ExamBatch<X>>();
  for (const x of exams) {
    const key = `${x.examOn}|${x.kind}|${placeKey(x.place)}`;
    const batch = batches.get(key);
    if (batch) batch.exams.push(x);
    else batches.set(key, { key, kind: x.kind, examOn: x.examOn, place: x.place, exams: [x] });
  }
  return [...batches.values()];
}

export const sameBatch = (a: BatchExam, b: BatchExam) => a.examOn === b.examOn && a.kind === b.kind && placeKey(a.place) === placeKey(b.place);

/** Who the reminder would go to: something missing, a phone, not reminded before, and the exam not over. */
export function canRemind(x: { missing: number | null; phone: string | null; reminded: boolean; examOn: string }, today: string): boolean {
  return Boolean(x.missing && x.phone && !x.reminded && x.examOn >= today);
}

/** Moves one requirement a step up or down and returns the rows whose place in the list has to be saved. */
export function moveRequirement(list: readonly Requirement[], id: string, step: -1 | 1): { id: string; sort: number }[] {
  const from = list.findIndex((r) => r.id === id);
  const to = from + step;
  if (from < 0 || to < 0 || to >= list.length) return [];
  const next = [...list];
  [next[from], next[to]] = [next[to], next[from]];
  return next.map((r, i) => ({ id: r.id, sort: (i + 1) * 10, was: r.sort })).filter((r) => r.sort !== r.was).map(({ id: rid, sort }) => ({ id: rid, sort }));
}
