import "server-only";
import { createClient } from "@/lib/supabase/server";
import { drivingErrorKey } from "@/lib/driving-errors";
import { addDays, addisInstant, addisDay } from "@/lib/addis-time";
import type { Enums } from "@/lib/database.types";
import type { DocumentKind, Skill } from "@/server/validation";
import { skillsGained, withSkills } from "@/lib/lesson-skills";
import { balanceAfterPayment, type PaymentReceipt } from "@/lib/driving-receipt";
import { phoneForms, phoneSearch } from "@/lib/phone";
import { sameName } from "@/lib/same-name";
import { longestWaiting } from "@/lib/idle-students";
import { listReplans } from "./replans";
import type { TaughtLesson } from "@/lib/instructor-pay";
import { readByIds, readPages } from "@/lib/read-pages";
import { getCorrections } from "./corrections";
import { SCAN_BUCKET } from "@/lib/document-scan";

/** The generated types mark every SQL function argument as non-null; these functions take null for "not given". */
const SQL_NULL = null as unknown as string;

export type Result<T = void> = { ok: true; data: T } | { ok: false; error: string };

function fail(error: { message: string; code?: string } | null): { ok: false; error: string } {
  // `paused` (Galmee holds the account) also comes with this code.
  if (error?.code === "42501" && drivingErrorKey(error.message) !== "locked") return { ok: false, error: "not_allowed" };
  return { ok: false, error: drivingErrorKey(error?.message) };
}

const BOARD_COLUMNS =
  "id, student_name, student_phone, course_name, status, start_on, fee, paid_total, balance, lessons_total, lessons_attended, lessons_booked, next_lesson_at, next_exam_on, next_exam_kind, next_due_on, overdue" as const;

export type StudentRow = {
  id: string;
  student_name: string;
  student_phone: string | null;
  course_name: string;
  status: string;
  start_on: string;
  fee: number;
  paid_total: number;
  balance: number;
  lessons_total: number;
  lessons_attended: number;
  lessons_booked: number;
  next_lesson_at: string | null;
  next_exam_on: string | null;
  next_exam_kind: string | null;
  next_due_on: string | null;
  overdue: number;
  /** Only in the list of students without a next lesson: the last one they came to. */
  last_lesson_at?: string | null;
};

export type BoardFilter = "all" | "idle" | "owes" | "finished" | "exam" | "stopped";
const BOARD_LIMIT = 100;
const MAX_STUDENTS = 10_000;

/** Commas and parentheses would break a PostgREST `or` filter; wildcards would widen it. */
function safeTerm(q: string) {
  return q.replace(/[,()%_*\\]/g, " ").trim();
}

/** Students for the board: the first hundred, or every one with `all`, and how many there are. */
export async function listStudents(q: string, filter: BoardFilter, all = false): Promise<{ rows: StudentRow[]; total: number }> {
  const supabase = await createClient();
  const term = safeTerm(q);
  const phone = phoneSearch(term);
  const page = (from: number, to: number) => {
    let query = supabase.from("dr_student_board").select(BOARD_COLUMNS, { count: "exact" });
    query = filter === "stopped" ? query.eq("status", "withdrawn") : query.neq("status", "withdrawn");
    if (term) query = query.or(`student_name.ilike.%${term}%,student_phone.ilike.%${phone ?? term}%`);
    if (filter === "owes") query = query.gt("balance", 0).order("overdue", { ascending: false }).order("balance", { ascending: false });
    else if (filter === "finished") query = query.gt("balance", 0).order("balance", { ascending: false });
    else if (filter === "idle") query = query.eq("status", "active").is("next_lesson_at", null).order("start_on");
    else if (filter === "exam") query = query.not("next_exam_on", "is", null).order("next_exam_on");
    else query = query.order("status").order("student_name");
    // The id last keeps pages from repeating or skipping students with the same name or balance.
    return query.order("id").range(from, to);
  };
  // "Finished, owes" compares two columns, which the API cannot do: every student who owes is read and sifted here.
  if (filter !== "idle" && (all || filter === "finished")) {
    const { rows } = await readPages(page, MAX_STUDENTS);
    const found = (rows as StudentRow[]).filter((s) => filter !== "finished" || s.status === "completed" || s.lessons_attended >= s.lessons_total);
    return { rows: all ? found : found.slice(0, BOARD_LIMIT), total: found.length };
  }
  if (filter === "idle") {
    const { rows } = await readPages(page, MAX_STUDENTS);
    const waiting = (rows as StudentRow[]).filter((s) => s.lessons_attended < s.lessons_total);
    const lessons = await readByIds(waiting.map((s) => s.id), (some, from, to) =>
      supabase.from("dr_lessons").select("id, enrollment_id, starts_at").in("enrollment_id", some).eq("status", "attended").order("id").range(from, to),
    );
    return { rows: longestWaiting(waiting, lessons), total: waiting.length };
  }
  const { data, error, count } = await page(0, BOARD_LIMIT - 1);
  if (error) throw error;
  return { rows: data as StudentRow[], total: count ?? data.length };
}

export type StudentCard = {
  student: StudentRow;
  /** The person behind the enrolment, as in the shared customer book. */
  customerId: string | null;
  nationalId: string | null;
  lessonMinutes: number;
  documents: DocumentKind[];
  /** Stored scan path per paper, for papers that have one. */
  scans: Partial<Record<DocumentKind, string>>;
  lessons: LessonRow[];
  /** Each skill the student has shown in an attended lesson, with the first lesson start. */
  skills: { skill: Skill; firstAt: string }[];
  installments: { id: string; seq: number; dueOn: string; amount: number; paid: number }[];
  payments: { id: string; amount: number; method: Enums<"pay_method">; reference: string | null; createdAt: string }[];
  exams: { id: string; kind: string; examOn: string; place: string | null; result: string }[];
};

export type LessonRow = {
  id: string;
  enrollment_id: string;
  student_name: string;
  instructor_id: string;
  instructor_name: string;
  vehicle_id: string | null;
  vehicle_plate: string | null;
  starts_at: string;
  ends_at: string;
  status: string;
  /** Skills ticked for this lesson; only attended lessons have any. */
  skills: Skill[];
};

const LESSON_COLUMNS =
  "id, enrollment_id, student_name, instructor_id, instructor_name, vehicle_id, vehicle_plate, starts_at, ends_at, status" as const;

export async function getStudent(id: string): Promise<StudentCard | null> {
  const supabase = await createClient();
  const [board, enrollment, documents, lessons, installments, payments, exams, skills] = await Promise.all([
    supabase.from("dr_student_board").select(BOARD_COLUMNS).eq("id", id).maybeSingle(),
    supabase.from("dr_enrollments").select("customer_id, national_id, lesson_minutes").eq("id", id).maybeSingle(),
    supabase.from("dr_documents").select("kind, file_path").eq("enrollment_id", id),
    supabase.from("dr_lesson_board").select(LESSON_COLUMNS).eq("enrollment_id", id).order("starts_at", { ascending: false }).limit(200),
    supabase.from("dr_installments").select("id, seq, due_on, amount, paid").eq("enrollment_id", id).order("seq"),
    supabase.from("dr_payments").select("id, amount, method, reference, created_at").eq("enrollment_id", id).order("created_at", { ascending: false }).limit(100),
    supabase.from("dr_exams").select("id, kind, exam_on, place, result").eq("enrollment_id", id).order("exam_on", { ascending: false }),
    supabase.from("dr_lesson_skills").select("lesson_id, skill").eq("enrollment_id", id),
  ]);
  for (const r of [board, enrollment, documents, lessons, installments, payments, exams, skills]) if (r.error) throw r.error;
  const lessonRows = withSkills((lessons.data ?? []) as Omit<LessonRow, "skills">[], skills.data ?? []);
  if (!board.data) return null;
  return {
    student: board.data as StudentRow,
    customerId: enrollment.data?.customer_id ?? null,
    nationalId: enrollment.data?.national_id ?? null,
    lessonMinutes: enrollment.data?.lesson_minutes ?? 60,
    documents: (documents.data ?? []).map((d) => d.kind as DocumentKind),
    scans: Object.fromEntries((documents.data ?? []).filter((d) => d.file_path).map((d) => [d.kind, d.file_path as string])),
    lessons: lessonRows,
    skills: skillsGained(lessonRows),
    installments: (installments.data ?? []).map((i) => ({ id: i.id, seq: i.seq, dueOn: i.due_on, amount: i.amount, paid: i.paid })),
    payments: (payments.data ?? []).map((p) => ({
      id: p.id, amount: p.amount, method: p.method as Enums<"pay_method">, reference: p.reference, createdAt: p.created_at,
    })),
    exams: (exams.data ?? []).map((x) => ({ id: x.id, kind: x.kind, examOn: x.exam_on, place: x.place, result: x.result })),
  };
}

/** Corrects a student's name and phone. Owner and managers (the table policy says the same); a phone another student has is refused. */
export async function updateStudent(enrollment: string, input: { name: string; phone?: string }): Promise<Result> {
  const supabase = await createClient();
  const { data: row, error } = await supabase.from("dr_enrollments").select("customer_id").eq("id", enrollment).maybeSingle();
  if (error) return fail(error);
  if (!row) return { ok: false, error: "enrollment_not_found" };
  if (input.phone) {
    const other = await supabase.from("customers").select("id").in("phone", phoneForms(input.phone)).neq("id", row.customer_id).limit(1);
    if (other.error) return fail(other.error);
    if (other.data.length > 0) return { ok: false, error: "phone_taken" };
  }
  const saved = await supabase.from("customers").update({ name: input.name, phone: input.phone ?? null }).eq("id", row.customer_id).select("id");
  if (saved.error) return fail(saved.error);
  return saved.data.length === 1 ? { ok: true, data: undefined } : { ok: false, error: "not_allowed" };
}

/** The student's course as it is set up: its licence class and how long one lesson is. */
export async function getCourseOf(enrollment: string): Promise<{ licenceClass: string | null; lessonMinutes: number | null }> {
  const supabase = await createClient();
  const { data, error } = await supabase.from("dr_enrollments").select("dr_courses(licence_class, lesson_minutes)").eq("id", enrollment).maybeSingle();
  if (error) throw error;
  return { licenceClass: data?.dr_courses?.licence_class ?? null, lessonMinutes: data?.dr_courses?.lesson_minutes ?? null };
}

/** One course payment with what the student owed right after it, for the fee receipt. Null when it is not this student's. */
export async function getPaymentReceipt(paymentId: string, enrollmentId: string): Promise<PaymentReceipt | null> {
  const supabase = await createClient();
  const [payment, board, all, corrections, replans, closed] = await Promise.all([
    supabase.from("dr_payments").select("id, enrollment_id, amount, method, reference, created_at").eq("id", paymentId).eq("enrollment_id", enrollmentId).maybeSingle(),
    supabase.from("dr_student_board").select("student_name, student_phone, course_name, fee, balance").eq("id", enrollmentId).maybeSingle(),
    supabase.from("dr_payments").select("id, amount, created_at").eq("enrollment_id", enrollmentId).limit(1000),
    getCorrections(enrollmentId),
    listReplans(enrollmentId),
    // What `dr_stop_student` let off: the only repayment of a course without a payment that has a note.
    supabase.from("credit_ledger").select("amount, created_at").eq("ref_table", "dr_enrollments").eq("ref_id", enrollmentId).eq("note", "closed, no money received"),
  ]);
  for (const r of [payment, board, all, closed]) if (r.error) throw r.error;
  if (!payment.data || !board.data) return null;
  const p = payment.data;
  const b = board.data;
  return {
    id: p.id, enrollmentId: p.enrollment_id, amount: Number(p.amount), method: p.method, reference: p.reference, createdAt: p.created_at,
    studentName: b.student_name ?? "", studentPhone: b.student_phone, courseName: b.course_name ?? "", fee: Number(b.fee),
    balanceAfter: balanceAfterPayment(
      Number(b.balance),
      { id: p.id, createdAt: p.created_at },
      (all.data ?? []).map((x) => ({ id: x.id, amount: Number(x.amount), createdAt: x.created_at })),
      [...corrections.cancelled.values(), ...corrections.extras],
      [...(replans ?? []).map((r) => ({ amount: r.discount, at: r.at })), ...(closed.data ?? []).map((c) => ({ amount: Number(c.amount), at: c.created_at }))],
    ),
    cancelled: corrections.cancelled.get(p.id) ?? null,
  };
}

export async function listLessonsForDay(day: string, instructor?: string, vehicle?: string): Promise<LessonRow[]> {
  const supabase = await createClient();
  const { rows: found } = await readPages((from, to) => {
    let q = supabase
      .from("dr_lesson_board")
      .select(LESSON_COLUMNS)
      .gte("starts_at", addisInstant(day, "00:00"))
      .lt("starts_at", addisInstant(addDays(day, 1), "00:00"))
      .neq("status", "cancelled");
    if (instructor) q = q.eq("instructor_id", instructor);
    if (vehicle) q = q.eq("vehicle_id", vehicle);
    return q.order("starts_at").order("id").range(from, to);
  }, 5000);
  const rows = found as Omit<LessonRow, "skills">[];
  const attended = rows.filter((l) => l.status === "attended").map((l) => l.id);
  if (attended.length === 0) return withSkills(rows, []);
  const skills = await readByIds(attended, (some, from, to) => supabase.from("dr_lesson_skills").select("lesson_id, skill").in("lesson_id", some).order("id").range(from, to));
  return withSkills(rows, skills);
}

/** Lessons of days before `today` that nobody marked, the newest day first. */
export async function listUnmarkedLessons(today: string): Promise<LessonRow[]> {
  const supabase = await createClient();
  const { rows } = await readPages(
    (from, to) =>
      supabase.from("dr_lesson_board").select(LESSON_COLUMNS).eq("status", "scheduled").lt("starts_at", addisInstant(today, "00:00"))
        .order("starts_at", { ascending: false }).order("id").range(from, to),
    5000,
  );
  return withSkills(rows as Omit<LessonRow, "skills">[], []);
}

export async function countUnmarkedLessons(today: string): Promise<number> {
  const supabase = await createClient();
  const { count, error } = await supabase.from("dr_lessons").select("id", { count: "exact", head: true }).eq("status", "scheduled").lt("starts_at", addisInstant(today, "00:00"));
  if (error) throw error;
  return count ?? 0;
}

/** Instructor, start and status of every lesson in the seven days from `monday`. */
export async function listWeekLessons(monday: string): Promise<{ instructor_id: string; starts_at: string; status: string }[]> {
  const supabase = await createClient();
  const { rows } = await readPages(
    (from, to) =>
      supabase.from("dr_lessons").select("id, instructor_id, starts_at, status")
        .gte("starts_at", addisInstant(monday, "00:00")).lt("starts_at", addisInstant(addDays(monday, 7), "00:00"))
        .order("starts_at").order("id").range(from, to),
    10_000,
  );
  return rows;
}

/** Every lesson that starts in `from <= t < to` (UTC), for the pay of the instructors. */
export async function listTaughtLessons(from: string, to: string): Promise<TaughtLesson[]> {
  const supabase = await createClient();
  const { rows, capped } = await readPages(
    (a, b) => supabase.from("dr_lessons").select("id, instructor_id, starts_at, ends_at, status").gte("starts_at", from).lt("starts_at", to).order("starts_at").order("id").range(a, b),
    20_000,
  );
  // Pay worked out from half of the lessons would be a wrong number shown as a right one.
  if (capped) throw new Error("instructor_pay_too_many_lessons");
  return rows.map((l) => ({ instructorId: l.instructor_id, startsAt: l.starts_at, endsAt: l.ends_at, status: l.status, day: addisDay(l.starts_at) }));
}

export type ExamRow = {
  id: string; kind: string; examOn: string; place: string | null; enrollmentId: string; studentName: string;
};

export async function listUpcomingExams(): Promise<ExamRow[]> {
  const supabase = await createClient();
  const { rows: exams } = await readPages(
    (from, to) => supabase.from("dr_exams").select("id, kind, exam_on, place, enrollment_id").eq("result", "pending").order("exam_on").order("id").range(from, to),
    5000,
  );
  if (exams.length === 0) return [];
  const students = await readByIds([...new Set(exams.map((x) => x.enrollment_id))], (some, from, to) =>
    supabase.from("dr_student_board").select("id, student_name").in("id", some).order("id").range(from, to),
  );
  const names = new Map(students.map((s) => [s.id, s.student_name]));
  return exams.map((x) => ({
    id: x.id, kind: x.kind, examOn: x.exam_on, place: x.place, enrollmentId: x.enrollment_id, studentName: names.get(x.enrollment_id) ?? "",
  }));
}

export type CourseRow = { id: string; name: string; licence_class: string | null; lessons_total: number; lesson_minutes: number; fee: number; active: boolean };
export type InstructorRow = { id: string; name: string; phone: string | null; active: boolean };
export type VehicleRow = { id: string; plate: string; label: string | null; active: boolean };

export async function listCourses(): Promise<CourseRow[]> {
  const supabase = await createClient();
  const { data, error } = await supabase.from("dr_courses").select("id, name, licence_class, lessons_total, lesson_minutes, fee, active").order("name");
  if (error) throw error;
  return data;
}

export async function listInstructors(): Promise<InstructorRow[]> {
  const supabase = await createClient();
  const { data, error } = await supabase.from("dr_instructors").select("id, name, phone, active").order("name");
  if (error) throw error;
  return data;
}

export async function listVehicles(): Promise<VehicleRow[]> {
  const supabase = await createClient();
  const { data, error } = await supabase.from("dr_vehicles").select("id, plate, label, active").order("plate");
  if (error) throw error;
  return data;
}

/** Whose phone this is already, when it is somebody of another name: `dr_enroll` would register the student as that person. */
async function phoneOfAnother(phone: string, name: string): Promise<Result<string | null>> {
  const supabase = await createClient();
  const { data, error } = await supabase.from("customers").select("name").eq("phone", phone).order("created_at").limit(1);
  if (error) return fail(error);
  return { ok: true, data: data[0] && !sameName(data[0].name, name) ? data[0].name : null };
}

export type EnrollResult = Result<string> | { ok: false; error: "phone_of_other"; who: string };

export async function enroll(input: {
  name: string; phone?: string; nationalId?: string; course: string; start: string; down: number;
  method: Enums<"pay_method">; installments: number; firstDue?: string; documents: DocumentKind[]; clientRef: string;
}): Promise<EnrollResult> {
  if (input.phone) {
    const other = await phoneOfAnother(input.phone, input.name);
    if (!other.ok) return other;
    if (other.data !== null) return { ok: false, error: "phone_of_other", who: other.data };
  }
  const supabase = await createClient();
  const { data, error } = await supabase.rpc("dr_enroll", {
    p_name: input.name, p_phone: input.phone ?? SQL_NULL, p_course: input.course, p_start: input.start,
    p_national_id: input.nationalId, p_documents: input.documents, p_down: input.down, p_method: input.method,
    p_installments: input.installments, p_first_due: input.firstDue, p_client_ref: input.clientRef,
  });
  return error ? fail(error) : { ok: true, data };
}

/** Which of these registration references are already in the school (null when the lookup failed). */
export async function existingClientRefs(refs: string[]): Promise<string[] | null> {
  const supabase = await createClient();
  const found: string[] = [];
  for (let i = 0; i < refs.length; i += 150) {
    const { data, error } = await supabase.from("dr_enrollments").select("client_ref").in("client_ref", refs.slice(i, i + 150));
    if (error) return null;
    for (const d of data) if (d.client_ref) found.push(d.client_ref);
  }
  return found;
}

export async function bookLesson(input: { enrollment: string; instructor: string; vehicle?: string; date: string; time: string; clientRef: string }): Promise<Result> {
  const supabase = await createClient();
  const { error } = await supabase.rpc("dr_book_lesson", {
    p_enrollment: input.enrollment, p_instructor: input.instructor, p_vehicle: input.vehicle ?? SQL_NULL,
    p_starts_at: addisInstant(input.date, input.time), p_client_ref: input.clientRef,
  });
  return error ? fail(error) : { ok: true, data: undefined };
}

export async function addExam(input: { enrollment: string; kind: string; examOn: string; place?: string; clientRef: string }): Promise<Result> {
  const supabase = await createClient();
  const { error } = await supabase.rpc("dr_add_exam", {
    p_enrollment: input.enrollment, p_kind: input.kind, p_exam_on: input.examOn, p_place: input.place, p_client_ref: input.clientRef,
  });
  return error ? fail(error) : { ok: true, data: undefined };
}

export async function recordExamResult(exam: string, result: string): Promise<Result> {
  const supabase = await createClient();
  const { error } = await supabase.rpc("dr_exam_result", { p_exam: exam, p_result: result });
  return error ? fail(error) : { ok: true, data: undefined };
}

export async function setDocument(enrollment: string, kind: DocumentKind, received: boolean): Promise<Result> {
  const supabase = await createClient();
  if (received) {
    const { error } = await supabase
      .from("dr_documents")
      .upsert({ enrollment_id: enrollment, kind }, { onConflict: "enrollment_id,kind", ignoreDuplicates: true });
    return error ? fail(error) : { ok: true, data: undefined };
  }
  // Undo also removes the stored scan, so a paper taken back leaves nothing behind in Storage.
  const { data, error } = await supabase
    .from("dr_documents")
    .delete()
    .eq("enrollment_id", enrollment)
    .eq("kind", kind)
    .select("file_path");
  if (error) return fail(error);
  const paths = (data ?? []).map((d) => d.file_path).filter((p): p is string => Boolean(p));
  if (paths.length > 0) await supabase.storage.from(SCAN_BUCKET).remove(paths);
  return { ok: true, data: undefined };
}

/**
 * Links an uploaded scan to a paper and marks it received. `dr_attach_document` checks the
 * path is this school's and this student's and that the file is really in the bucket.
 * The scan it replaces is removed when the role may delete files (owners and managers);
 * for desk staff the storage rule keeps it, and an owner can clear it later.
 */
export async function attachScan(enrollment: string, kind: DocumentKind, path: string, mayDelete: boolean): Promise<Result> {
  const supabase = await createClient();
  const { data: replaced, error } = await supabase.rpc("dr_attach_document", { p_enrollment: enrollment, p_kind: kind, p_path: path });
  if (error) return fail(error);
  if (replaced && mayDelete) await supabase.storage.from(SCAN_BUCKET).remove([replaced]);
  return { ok: true, data: undefined };
}

export async function addCourse(input: { name: string; licenceClass?: string; lessonsTotal: number; lessonMinutes: number; fee: number }): Promise<Result> {
  const supabase = await createClient();
  const { error } = await supabase.from("dr_courses").insert({
    name: input.name, licence_class: input.licenceClass ?? null, lessons_total: input.lessonsTotal, lesson_minutes: input.lessonMinutes, fee: input.fee,
  });
  if (error?.code === "23505") return { ok: false, error: "name_taken" };
  return error ? fail(error) : { ok: true, data: undefined };
}

export async function addInstructor(name: string, phone?: string): Promise<Result> {
  const supabase = await createClient();
  const { error } = await supabase.from("dr_instructors").insert({ name, phone: phone ?? null });
  if (error?.code === "23505") return { ok: false, error: "name_taken" };
  return error ? fail(error) : { ok: true, data: undefined };
}

export async function addVehicle(plate: string, label?: string): Promise<Result> {
  const supabase = await createClient();
  const { error } = await supabase.from("dr_vehicles").insert({ plate: plate.toUpperCase(), label: label ?? null });
  if (error?.code === "23505") return { ok: false, error: "plate_taken" };
  return error ? fail(error) : { ok: true, data: undefined };
}

/** RLS hides the row from staff: no error, nothing updated. */
const edited = (res: { data: unknown[] | null; error: Parameters<typeof fail>[0] | null }, taken: string): Result => {
  if (res.error) return (res.error as { code?: string }).code === "23505" ? { ok: false, error: taken } : fail(res.error);
  return res.data?.length === 1 ? { ok: true, data: undefined } : { ok: false, error: "not_allowed" };
};

export async function editCourse(id: string, input: { name: string; licenceClass?: string; lessonsTotal: number; lessonMinutes: number; fee: number }): Promise<Result> {
  const supabase = await createClient();
  return edited(
    await supabase
      .from("dr_courses")
      .update({ name: input.name, licence_class: input.licenceClass ?? null, lessons_total: input.lessonsTotal, lesson_minutes: input.lessonMinutes, fee: input.fee })
      .eq("id", id)
      .select("id"),
    "name_taken",
  );
}

export async function editInstructor(id: string, name: string, phone?: string): Promise<Result> {
  const supabase = await createClient();
  return edited(await supabase.from("dr_instructors").update({ name, phone: phone ?? null }).eq("id", id).select("id"), "name_taken");
}

export async function editVehicle(id: string, plate: string, label?: string): Promise<Result> {
  const supabase = await createClient();
  return edited(await supabase.from("dr_vehicles").update({ plate: plate.toUpperCase(), label: label ?? null }).eq("id", id).select("id"), "plate_taken");
}

export async function setActive(table: "dr_courses" | "dr_instructors" | "dr_vehicles", id: string, active: boolean): Promise<Result> {
  const supabase = await createClient();
  const { data, error } = await supabase.from(table).update({ active }).eq("id", id).select("id");
  if (error) return fail(error);
  // RLS hides the row from staff: no error, nothing updated.
  return data.length === 0 ? { ok: false, error: "not_allowed" } : { ok: true, data: undefined };
}

export async function loadDemoData(): Promise<Result> {
  const supabase = await createClient();
  const { error } = await supabase.rpc("dr_load_demo");
  return error ? fail(error) : { ok: true, data: undefined };
}

export function todayInAddis() {
  return addisDay();
}
