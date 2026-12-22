import "server-only";
import { createClient } from "@/lib/supabase/server";
import { drivingErrorKey } from "@/lib/driving-errors";
import { cellsByExam, moveRequirement as reorder, sameBatch, type Cells, type ComputedRule, type Requirement, type RequirementKind } from "@/lib/exam-readiness";
import type { DocumentKind } from "@/server/validation";
import type { Result } from "./driving";

/** The database reads at most this many exams in one readiness call. */
const CHUNK = 200;
const NO_EXAM = "00000000-0000-0000-0000-000000000000";
/** The generated types mark every SQL function argument as non-null; these functions take null for "not given". */
const SQL_NULL = null as unknown as string;

function fail(error: { message: string }): { ok: false; error: string } {
  return { ok: false, error: drivingErrorKey(error.message) };
}

async function readRequirements(): Promise<Requirement[]> {
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("dr_exam_requirements")
    .select("id, name, name_am, name_om, kind, document_kind, computed_rule, sort, active")
    .order("sort").order("name").order("id");
  if (error) throw error;
  return data.map((r) => ({
    id: r.id, name: r.name, nameAm: r.name_am, nameOm: r.name_om, kind: r.kind as RequirementKind,
    documentKind: r.document_kind as DocumentKind | null, computedRule: r.computed_rule as ComputedRule | null, sort: r.sort, active: r.active,
  }));
}

/** Everything the transport office wants before an exam, in list order. A new school gets the usual list first. */
export async function listRequirements(): Promise<Requirement[]> {
  const list = await readRequirements();
  if (list.length > 0) return list;
  await readReadiness([NO_EXAM]); // Fills in the usual list for a school that has none.
  return readRequirements();
}

/** Readiness of these exams, by exam id. */
export async function readReadiness(exams: string[]): Promise<Map<string, Cells>> {
  if (exams.length === 0) return new Map();
  const supabase = await createClient();
  const chunks = Array.from({ length: Math.ceil(exams.length / CHUNK) }, (_, i) => exams.slice(i * CHUNK, (i + 1) * CHUNK));
  const all = new Map<string, Cells>();
  for (const chunk of chunks) {
    // One row per exam and requirement: read in pages, because an answer holds at most 1000 rows.
    for (let from = 0; ; from += 1000) {
      const { data, error } = await supabase.rpc("dr_exam_readiness", { p_exams: chunk }).order("exam_id").order("requirement_id").range(from, from + 999);
      if (error) throw error;
      for (const [exam, cells] of cellsByExam(data)) all.set(exam, { ...all.get(exam), ...cells });
      if (data.length < 1000) break;
    }
  }
  return all;
}

export type BatchStudent = {
  examId: string;
  enrollmentId: string;
  name: string;
  phone: string | null;
  nationalId: string | null;
  birthOn: string | null;
  licenceClass: string | null;
  papers: number;
  reminded: boolean;
  cells: Cells | undefined;
};
export type ExamBatchDTO = { kind: string; examOn: string; place: string | null; requirements: Requirement[]; students: BatchStudent[] };

/** The exam `id` and every other exam still waiting on the same day, of the same kind and at the same place. */
export async function getExamBatch(id: string): Promise<ExamBatchDTO | null> {
  const supabase = await createClient();
  const { data: anchor, error } = await supabase.from("dr_exams").select("id, kind, exam_on, place").eq("id", id).maybeSingle();
  if (error) throw error;
  if (!anchor) return null;
  const { data: sameDay, error: dayError } = await supabase
    .from("dr_exams").select("id, kind, exam_on, place, enrollment_id")
    .eq("exam_on", anchor.exam_on).eq("kind", anchor.kind).eq("result", "pending").limit(CHUNK);
  if (dayError) throw dayError;
  const toBatch = (x: { id: string; kind: string; exam_on: string; place: string | null }) => ({ id: x.id, kind: x.kind, examOn: x.exam_on, place: x.place });
  const exams = sameDay.filter((x) => sameBatch(toBatch(x), toBatch(anchor)));
  const enrollments = exams.map((x) => x.enrollment_id);
  const examIds = exams.map((x) => x.id);
  const requirements = (await listRequirements()).filter((r) => r.active);
  if (exams.length === 0) return { kind: anchor.kind, examOn: anchor.exam_on, place: anchor.place, requirements, students: [] };

  const [board, details, papers, reminders, courses, cells] = await Promise.all([
    supabase.from("dr_student_board").select("id, student_name, student_phone").in("id", enrollments),
    supabase.from("dr_enrollments").select("id, national_id, birth_on, course_id").in("id", enrollments),
    supabase.from("dr_documents").select("enrollment_id").in("enrollment_id", enrollments),
    supabase.from("dr_exam_nudges").select("exam_id").in("exam_id", examIds),
    supabase.from("dr_courses").select("id, licence_class"),
    readReadiness(examIds),
  ]);
  for (const r of [board, details, papers, reminders, courses]) if (r.error) throw r.error;
  const people = new Map((board.data ?? []).map((b) => [b.id, b]));
  const info = new Map((details.data ?? []).map((d) => [d.id, d]));
  const classes = new Map((courses.data ?? []).map((c) => [c.id, c.licence_class]));
  const reminded = new Set((reminders.data ?? []).map((n) => n.exam_id));
  const students = exams.map((x) => {
    const d = info.get(x.enrollment_id);
    return {
      examId: x.id, enrollmentId: x.enrollment_id, name: people.get(x.enrollment_id)?.student_name ?? "", phone: people.get(x.enrollment_id)?.student_phone ?? null,
      nationalId: d?.national_id ?? null, birthOn: d?.birth_on ?? null, licenceClass: (d && classes.get(d.course_id)) ?? null,
      papers: (papers.data ?? []).filter((p) => p.enrollment_id === x.enrollment_id).length, reminded: reminded.has(x.id), cells: cells.get(x.id),
    };
  });
  students.sort((a, b) => a.name.localeCompare(b.name));
  return { kind: anchor.kind, examOn: anchor.exam_on, place: anchor.place, requirements, students };
}

export async function getBirthDate(enrollment: string): Promise<string | null> {
  const supabase = await createClient();
  const { data, error } = await supabase.from("dr_enrollments").select("birth_on").eq("id", enrollment).maybeSingle();
  if (error) throw error;
  return data?.birth_on ?? null;
}

export async function setBirthDate(enrollment: string, birthOn: string | null): Promise<Result> {
  const supabase = await createClient();
  const { error } = await supabase.rpc("dr_set_birth_date", { p_enrollment: enrollment, p_birth_on: birthOn ?? SQL_NULL });
  return error ? fail(error) : { ok: true, data: undefined };
}

export async function setCheck(input: { exam: string; requirement: string; state: string; note?: string }): Promise<Result> {
  const supabase = await createClient();
  const { error } = await supabase.rpc("dr_set_check", { p_exam: input.exam, p_requirement: input.requirement, p_state: input.state, p_note: input.note });
  return error ? fail(error) : { ok: true, data: undefined };
}

/** One SMS per student who still misses something; returns how many were queued. */
export async function remindStudents(exams: string[]): Promise<Result<number>> {
  const supabase = await createClient();
  const { data, error } = await supabase.rpc("dr_queue_exam_nudges", { p_exams: exams });
  return error ? fail(error) : { ok: true, data };
}

type RequirementInput = Pick<Requirement, "name" | "nameAm" | "nameOm" | "kind" | "documentKind" | "computedRule" | "sort">;

export async function saveRequirement(id: string | null, r: RequirementInput): Promise<Result> {
  const supabase = await createClient();
  const { error } = await supabase.rpc("dr_save_requirement", {
    p_id: id ?? SQL_NULL, p_name: r.name, p_name_am: r.nameAm ?? SQL_NULL, p_name_om: r.nameOm ?? SQL_NULL, p_kind: r.kind,
    p_document_kind: r.documentKind ?? undefined, p_computed_rule: r.computedRule ?? undefined, p_sort: r.sort,
  });
  return error ? fail(error) : { ok: true, data: undefined };
}

export async function toggleRequirement(id: string, active: boolean): Promise<Result> {
  const supabase = await createClient();
  const { error } = await supabase.rpc("dr_toggle_requirement", { p_id: id, p_active: active });
  return error ? fail(error) : { ok: true, data: undefined };
}

export async function moveRequirement(id: string, step: -1 | 1): Promise<Result> {
  const list = await readRequirements();
  const byId = new Map(list.map((r) => [r.id, r]));
  for (const change of reorder(list, id, step)) {
    const r = byId.get(change.id);
    if (!r) continue;
    const result = await saveRequirement(r.id, { ...r, sort: change.sort });
    if (!result.ok) return result;
  }
  return { ok: true, data: undefined };
}
