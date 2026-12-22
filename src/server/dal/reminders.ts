import "server-only";
import { createClient } from "@/lib/supabase/server";
import { drivingErrorKey } from "@/lib/driving-errors";

/** The kinds of SMS a school can switch on. All off until an owner or manager chooses, because SMS costs money. */
export const REMINDER_KINDS = ["lessons", "installments", "exams"] as const;
export type ReminderKind = (typeof REMINDER_KINDS)[number];
export type ReminderSettings = Record<ReminderKind, boolean>;

export async function getReminderSettings(): Promise<ReminderSettings> {
  const supabase = await createClient();
  const { data, error } = await supabase.from("dr_reminder_settings").select("lessons, installments, exams").maybeSingle();
  if (error) throw error;
  return data ?? { lessons: false, installments: false, exams: false };
}

export async function saveReminderSettings(tenantId: string, settings: ReminderSettings): Promise<{ ok: true } | { ok: false; error: string }> {
  const supabase = await createClient();
  const { error } = await supabase.from("dr_reminder_settings").upsert({ tenant_id: tenantId, ...settings, updated_at: new Date().toISOString() });
  return error ? { ok: false, error: error.code === "42501" ? "not_allowed" : "generic" } : { ok: true };
}

/** Queues what is due now for this school and answers how many students get a message. Never twice for the same thing. */
export async function queueReminders(): Promise<{ ok: true; count: number } | { ok: false; error: string }> {
  const supabase = await createClient();
  const { data, error } = await supabase.rpc("dr_queue_reminders");
  return error ? { ok: false, error: error.code === "42501" ? "not_allowed" : drivingErrorKey(error.message) } : { ok: true, count: Number(data ?? 0) };
}

export type SentReminder = { id: string; kind: "lessons" | "installment" | "exam"; forDay: string; at: string };

/** The latest reminders prepared for one student, newest first. */
export async function listStudentReminders(enrollment: string): Promise<SentReminder[]> {
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("dr_reminders")
    .select("id, kind, for_day, created_at")
    .eq("enrollment_id", enrollment)
    .order("created_at", { ascending: false })
    .order("id")
    .limit(6);
  if (error) throw error;
  return data.map((r) => ({ id: r.id, kind: r.kind as SentReminder["kind"], forDay: r.for_day, at: r.created_at }));
}
