import "server-only";
import { addDays, addisDay, addisInstant, addisTime } from "@/lib/addis-time";
import { readByIds, readPages } from "@/lib/read-pages";
import { createClient } from "@/lib/supabase/server";
import { listExamGaps, type ExamGapsDTO } from "./exam-gaps";
import { listInstructors, listStudents, listUpcomingExams } from "./driving";

export type Reminded = { id: string; name: string; phone: string | null };
export type LessonReminder = Reminded & { times: string[]; instructor: string };
export type MoneyReminder = Reminded & { amount: number; dueOn: string; late: boolean; key: string };
export type ExamReminder = Reminded & { examId: string; kind: string; examOn: string; place: string | null };
export type IdleReminder = Reminded & { left: number };
export type InstructorPlan = Reminded & { lessons: { time: string; student: string; plate: string | null }[] };
export type PhoneRemindersDTO = { lessonDay: string | null; instructors: InstructorPlan[]; lessons: LessonReminder[]; money: MoneyReminder[]; exams: ExamReminder[]; idle: IdleReminder[]; retakes: ExamGapsDTO["retakes"]; unsent: ExamGapsDTO["unsent"] };

/** How far ahead each kind of reminder looks. */
const LESSON_DAYS = 3;
const MONEY_DAYS = 3;
const EXAM_DAYS = 7;
const IDLE_SHOWN = 50;

/** Whom to write to today: the next lesson day, money that is late or nearly due, exams of the coming week, and students with no next lesson. */
export async function listPhoneReminders(today: string): Promise<PhoneRemindersDTO> {
  const supabase = await createClient();
  const [lessons, installments, exams, idle, instructors, gaps] = await Promise.all([
    readPages(
      (a, b) =>
        supabase
          .from("dr_lesson_board")
          .select("id, enrollment_id, student_name, instructor_id, instructor_name, vehicle_plate, starts_at")
          .eq("status", "scheduled")
          .gte("starts_at", addisInstant(addDays(today, 1), "00:00"))
          .lt("starts_at", addisInstant(addDays(today, 1 + LESSON_DAYS), "00:00"))
          .order("starts_at")
          .order("id")
          .range(a, b),
      5000,
    ),
    readPages((a, b) => supabase.from("dr_installments").select("id, enrollment_id, due_on, amount, paid").lte("due_on", addDays(today, MONEY_DAYS)).order("due_on").order("id").range(a, b), 20_000),
    listUpcomingExams(),
    listStudents("", "idle"),
    listInstructors(),
    listExamGaps(today),
  ]);
  const lessonDay = lessons.rows[0]?.starts_at ? addisDay(lessons.rows[0].starts_at) : null;
  const dayLessons = lessons.rows.flatMap((l) => (l.starts_at && l.enrollment_id && addisDay(l.starts_at) === lessonDay ? [{ student: l.enrollment_id, at: l.starts_at, instructor: l.instructor_name ?? "" }] : []));
  const open = installments.rows.filter((i) => Number(i.paid) < Number(i.amount));
  const soon = exams.filter((x) => x.examOn > today && x.examOn <= addDays(today, EXAM_DAYS));

  const ids = [...new Set([...dayLessons.map((l) => l.student), ...open.map((i) => i.enrollment_id), ...soon.map((x) => x.enrollmentId)])];
  const board = await readByIds(ids, (some, a, b) => supabase.from("dr_student_board").select("id, student_name, student_phone, status").in("id", some).order("id").range(a, b));
  const students = new Map(board.flatMap((s) => (s.id && s.status !== "withdrawn" ? [[s.id, { id: s.id, name: s.student_name ?? "", phone: s.student_phone }] as const] : [])));

  const byStudent = new Map<string, LessonReminder>();
  for (const l of dayLessons) {
    const who = students.get(l.student);
    if (!who) continue;
    const row = byStudent.get(l.student) ?? { ...who, times: [], instructor: l.instructor };
    row.times.push(addisTime(l.at));
    byStudent.set(l.student, row);
  }
  const plans = new Map<string, InstructorPlan>();
  for (const l of lessons.rows) {
    if (!l.starts_at || !l.instructor_id || addisDay(l.starts_at) !== lessonDay) continue;
    const plan = plans.get(l.instructor_id) ?? { id: l.instructor_id, name: l.instructor_name ?? "", phone: instructors.find((i) => i.id === l.instructor_id)?.phone ?? null, lessons: [] };
    plan.lessons.push({ time: addisTime(l.starts_at), student: l.student_name ?? "", plate: l.vehicle_plate });
    plans.set(l.instructor_id, plan);
  }
  const money = new Map<string, MoneyReminder>();
  for (const i of open) {
    const who = students.get(i.enrollment_id);
    if (!who) continue;
    const row = money.get(i.enrollment_id) ?? { ...who, amount: 0, dueOn: i.due_on, late: i.due_on < today, key: i.id };
    row.amount = (Math.round(row.amount * 100) + Math.round((Number(i.amount) - Number(i.paid)) * 100)) / 100;
    money.set(i.enrollment_id, row);
  }
  return {
    lessonDay,
    instructors: [...plans.values()],
    lessons: [...byStudent.values()],
    money: [...money.values()],
    exams: soon.flatMap((x) => {
      const who = students.get(x.enrollmentId);
      return who ? [{ ...who, examId: x.id, kind: x.kind, examOn: x.examOn, place: x.place }] : [];
    }),
    retakes: gaps.retakes.slice(0, IDLE_SHOWN),
    unsent: gaps.unsent.slice(0, IDLE_SHOWN),
    idle: idle.rows.slice(0, IDLE_SHOWN).map((s) => ({ id: s.id, name: s.student_name, phone: s.student_phone, left: s.lessons_total - s.lessons_attended })),
  };
}
