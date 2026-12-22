import "server-only";
import { cache } from "react";
import type { SupabaseClient } from "@supabase/supabase-js";
import { drivingErrorKey } from "@/lib/driving-errors";
import { isMissing, type Cancellation } from "@/lib/corrections";
import { readByIds, readPages } from "@/lib/read-pages";
import { createClient } from "@/lib/supabase/server";
import type { Result } from "./driving";

// Not in the generated types until the tables are on the live database.
const untyped = async () => (await createClient()) as unknown as SupabaseClient;

const CANCEL_COLUMNS = "payment_id, enrollment_id, amount, method, reason, created_at";
type CancelRow = { payment_id: string; enrollment_id: string; amount: number | string; method: string; reason: string; created_at: string };
const toCancellation = (r: CancelRow): Cancellation => ({ paymentId: r.payment_id, enrollmentId: r.enrollment_id, amount: Number(r.amount), method: r.method, reason: r.reason, at: r.created_at });

/** Whether this database can cancel payments, move exams, stop students and sell extra lessons. */
export const canCorrect = cache(async (): Promise<boolean> => {
  const { error } = await (await untyped()).from("dr_payment_cancellations").select("id").limit(1);
  if (error && !isMissing(error)) throw new Error(error.message);
  return !error;
});

export type StudentCorrections = {
  cancelled: Map<string, Cancellation>;
  extras: { id: string; lessons: number; amount: number; at: string }[];
  stopped: { at: string; reason: string } | null;
};

/** What was corrected on this student; null while the database cannot do it yet. */
export async function getCorrections(enrollment: string): Promise<StudentCorrections | null> {
  if (!(await canCorrect())) return null;
  const db = await untyped();
  const [cancelled, extras, state] = await Promise.all([
    db.from("dr_payment_cancellations").select(CANCEL_COLUMNS).eq("enrollment_id", enrollment),
    db.from("dr_extra_lessons").select("id, lessons, amount, created_at").eq("enrollment_id", enrollment).order("created_at"),
    db.from("dr_enrollments").select("stopped_at, stop_reason").eq("id", enrollment).maybeSingle(),
  ]);
  for (const r of [cancelled, extras, state]) if (r.error) throw new Error(r.error.message);
  return {
    cancelled: new Map(((cancelled.data ?? []) as CancelRow[]).map((r) => [r.payment_id, toCancellation(r)])),
    extras: ((extras.data ?? []) as { id: string; lessons: number; amount: number | string; created_at: string }[]).map((x) => ({ id: x.id, lessons: x.lessons, amount: Number(x.amount), at: x.created_at })),
    stopped: state.data?.stopped_at ? { at: state.data.stopped_at as string, reason: (state.data.stop_reason as string | null) ?? "" } : null,
  };
}

/** Cancellations made in [from, to), with who had recorded each payment. Empty while the database cannot cancel yet. */
export async function listCancellations(from: string, to: string): Promise<{ rows: Cancellation[]; recordedBy: Map<string, string | null> }> {
  if (!(await canCorrect())) return { rows: [], recordedBy: new Map() };
  const db = await untyped();
  const { rows } = await readPages<CancelRow>(
    async (a, b) => {
      const { data, error } = await db.from("dr_payment_cancellations").select(CANCEL_COLUMNS).gte("created_at", from).lt("created_at", to).order("created_at").order("payment_id").range(a, b);
      return { data: data as CancelRow[] | null, error };
    },
    20_000,
  );
  const supabase = await createClient();
  const payments = await readByIds(rows.map((r) => r.payment_id), (some, a, b) => supabase.from("dr_payments").select("id, created_by").in("id", some).order("id").range(a, b));
  return { rows: rows.map(toCancellation), recordedBy: new Map(payments.map((p) => [p.id, p.created_by])) };
}

async function call(fn: string, args: Record<string, unknown>): Promise<Result> {
  const { error } = await (await untyped()).rpc(fn, args);
  return error ? { ok: false, error: drivingErrorKey(error.message) } : { ok: true, data: undefined };
}

export const cancelPayment = (payment: string, reason: string) => call("dr_cancel_payment", { p_payment: payment, p_reason: reason });
export const moveExam = (exam: string, on: string, place: string | undefined) => call("dr_move_exam", { p_exam: exam, p_exam_on: on, p_place: place ?? null });
export const cancelExam = (exam: string) => call("dr_cancel_exam", { p_exam: exam });
export const stopStudent = (enrollment: string, reason: string, closeBalance: boolean) => call("dr_stop_student", { p_enrollment: enrollment, p_reason: reason, p_close_balance: closeBalance });
export const resumeStudent = (enrollment: string) => call("dr_resume_student", { p_enrollment: enrollment });
export const addLessons = (i: { enrollment: string; lessons: number; amount: number; due: string; clientRef: string }) =>
  call("dr_add_lessons", { p_enrollment: i.enrollment, p_lessons: i.lessons, p_amount: i.amount, p_due: i.due, p_client_ref: i.clientRef });
