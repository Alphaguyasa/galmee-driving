import "server-only";
import { drivingErrorKey } from "@/lib/driving-errors";
import { type Cancellation } from "@/lib/corrections";
import { readByIds, readPages } from "@/lib/read-pages";
import type { Database } from "@/lib/database.types";
import { createClient } from "@/lib/supabase/server";
import type { Result } from "./driving";

const CANCEL_COLUMNS = "payment_id, enrollment_id, amount, method, reason, created_at";
type CancelRow = { payment_id: string; enrollment_id: string; amount: number; method: string; reason: string; created_at: string };
const toCancellation = (r: CancelRow): Cancellation => ({ paymentId: r.payment_id, enrollmentId: r.enrollment_id, amount: Number(r.amount), method: r.method, reason: r.reason, at: r.created_at });

export type StudentCorrections = {
  cancelled: Map<string, Cancellation>;
  extras: { id: string; lessons: number; amount: number; at: string }[];
  stopped: { at: string; reason: string } | null;
};

/** What was corrected on this student. */
export async function getCorrections(enrollment: string): Promise<StudentCorrections> {
  const db = await createClient();
  const [cancelled, extras, state] = await Promise.all([
    db.from("dr_payment_cancellations").select(CANCEL_COLUMNS).eq("enrollment_id", enrollment),
    db.from("dr_extra_lessons").select("id, lessons, amount, created_at").eq("enrollment_id", enrollment).order("created_at"),
    db.from("dr_enrollments").select("stopped_at, stop_reason").eq("id", enrollment).maybeSingle(),
  ]);
  for (const r of [cancelled, extras, state]) if (r.error) throw new Error(r.error.message);
  return {
    cancelled: new Map((cancelled.data ?? []).map((r) => [r.payment_id, toCancellation(r)])),
    extras: (extras.data ?? []).map((x) => ({ id: x.id, lessons: x.lessons, amount: Number(x.amount), at: x.created_at })),
    stopped: state.data?.stopped_at ? { at: state.data.stopped_at, reason: state.data.stop_reason ?? "" } : null,
  };
}

/** Cancellations made in [from, to), with who had recorded each payment. */
export async function listCancellations(from: string, to: string): Promise<{ rows: Cancellation[]; recordedBy: Map<string, string | null> }> {
  const supabase = await createClient();
  const { rows } = await readPages(
    (a, b) => supabase.from("dr_payment_cancellations").select(CANCEL_COLUMNS).gte("created_at", from).lt("created_at", to).order("created_at").order("payment_id").range(a, b),
    20_000,
  );
  const payments = await readByIds(rows.map((r) => r.payment_id), (some, a, b) => supabase.from("dr_payments").select("id, created_by").in("id", some).order("id").range(a, b));
  return { rows: rows.map(toCancellation), recordedBy: new Map(payments.map((p) => [p.id, p.created_by])) };
}

type Fns = Database["public"]["Functions"];

/** `fn` is checked against the database's functions; arguments stay loose because SQL nulls are typed as optional. */
async function call(fn: keyof Fns, args: Record<string, unknown>): Promise<Result> {
  const { error } = await (await createClient()).rpc(fn, args as never);
  return error ? { ok: false, error: drivingErrorKey(error.message) } : { ok: true, data: undefined };
}

export const cancelPayment = (payment: string, reason: string) => call("dr_cancel_payment", { p_payment: payment, p_reason: reason });
export const moveExam = (exam: string, on: string, place: string | undefined) => call("dr_move_exam", { p_exam: exam, p_exam_on: on, p_place: place ?? null });
export const cancelExam = (exam: string) => call("dr_cancel_exam", { p_exam: exam });
export const stopStudent = (enrollment: string, reason: string, closeBalance: boolean) => call("dr_stop_student", { p_enrollment: enrollment, p_reason: reason, p_close_balance: closeBalance });
export const resumeStudent = (enrollment: string) => call("dr_resume_student", { p_enrollment: enrollment });
export const addLessons = (i: { enrollment: string; lessons: number; amount: number; due: string; clientRef: string }) =>
  call("dr_add_lessons", { p_enrollment: i.enrollment, p_lessons: i.lessons, p_amount: i.amount, p_due: i.due, p_client_ref: i.clientRef });
