import "server-only";
import { neverSent, retakesWaiting } from "@/lib/exam-gaps";
import { addDays } from "@/lib/addis-time";
import { readByIds, readPages } from "@/lib/read-pages";
import { createClient } from "@/lib/supabase/server";
import { getSession } from "./session";

export type ExamGap = { id: string; name: string; phone: string | null };
export type ExamGapsDTO = { retakes: (ExamGap & { kind: string; failedOn: string; times: number })[]; unsent: ExamGap[] };

/** Older than this and the student has given up or went elsewhere. */
const DAYS_BACK = 365;

/** Students who failed and have no new date, and students through with their lessons who never got one. */
export async function listExamGaps(today: string): Promise<ExamGapsDTO> {
  await getSession();
  const supabase = await createClient();
  const since = addDays(today, -DAYS_BACK);
  const [failed, done] = await Promise.all([
    readPages((a, b) => supabase.from("dr_exams").select("id, enrollment_id").eq("result", "failed").gte("exam_on", since).order("exam_on").order("id").range(a, b), 5000),
    readPages(
      (a, b) => supabase.from("dr_student_board").select("id, student_name, student_phone, status, lessons_attended, lessons_total").neq("status", "withdrawn").gte("start_on", since).order("start_on").order("id").range(a, b),
      10_000,
    ),
  ]);
  const through = done.rows.flatMap((s) => (s.id && (s.lessons_attended ?? 0) >= (s.lessons_total ?? 0) ? [{ id: s.id, name: s.student_name ?? "", phone: s.student_phone, lessons_attended: s.lessons_attended ?? 0, lessons_total: s.lessons_total ?? 0 }] : []));
  const exams = await readByIds([...new Set([...failed.rows.map((x) => x.enrollment_id), ...through.map((s) => s.id)])], (some, a, b) =>
    supabase.from("dr_exams").select("id, enrollment_id, kind, exam_on, result").in("enrollment_id", some).order("id").range(a, b),
  );
  const waiting = retakesWaiting(exams).filter((r) => r.failedOn >= since);
  const board = await readByIds([...new Set(waiting.map((r) => r.student))], (some, a, b) => supabase.from("dr_student_board").select("id, student_name, student_phone, status").in("id", some).order("id").range(a, b));
  const who = new Map(board.flatMap((s) => (s.id && s.status !== "withdrawn" ? [[s.id, { id: s.id, name: s.student_name ?? "", phone: s.student_phone }] as const] : [])));
  return {
    retakes: waiting.flatMap((r) => {
      const s = who.get(r.student);
      return s ? [{ ...s, kind: r.kind, failedOn: r.failedOn, times: r.times }] : [];
    }),
    unsent: neverSent(through, exams).map(({ id, name, phone }) => ({ id, name, phone })),
  };
}
