import "server-only";
import { drivingErrorKey } from "@/lib/driving-errors";
import { createClient } from "@/lib/supabase/server";
import type { Result } from "./driving";
import { getSession } from "./session";

/**
 * What a student owes, agreed again (`dr_replan`, kept in `dr_replans`). Newer than the generated types; a database without it
 * says the table is unknown, and then no screen offers it.
 */
type Failure = { message: string; code?: string } | null;
type Row = { id: string; new_parts: unknown[]; discount: number; reason: string | null; created_by_name: string | null; created_at: string };
type Db = {
  from(table: "dr_replans"): { select(columns: string): { eq(column: "enrollment_id", value: string): { order(column: "created_at"): PromiseLike<{ data: Row[] | null; error: Failure }> } } };
  rpc(fn: "dr_replan", args: { p_enrollment: string; p_parts: { due_on: string; amount: number }[]; p_discount: number; p_reason: string | null; p_client_ref: string }): PromiseLike<{ error: Failure }>;
};
const db = async () => (await createClient()) as unknown as Db;

export type Replan = { id: string; parts: number; discount: number; reason: string | null; by: string | null; at: string };

/** What was agreed again for this student; null when the database cannot do it yet. */
export async function listReplans(enrollment: string): Promise<Replan[] | null> {
  await getSession();
  const { data, error } = await (await db()).from("dr_replans").select("id, new_parts, discount, reason, created_by_name, created_at").eq("enrollment_id", enrollment).order("created_at");
  if (error) {
    if (error.code === "PGRST205" || error.code === "42P01") return null;
    throw new Error("load replans");
  }
  return (data ?? []).map((r) => ({ id: r.id, parts: r.new_parts.length, discount: Number(r.discount), reason: r.reason, by: r.created_by_name, at: r.created_at }));
}

export async function replan(i: { enrollment: string; parts: { due_on: string; amount: number }[]; discount: number; reason?: string; clientRef: string }): Promise<Result> {
  const { error } = await (await db()).rpc("dr_replan", { p_enrollment: i.enrollment, p_parts: i.parts, p_discount: i.discount, p_reason: i.reason ?? null, p_client_ref: i.clientRef });
  return error ? { ok: false, error: drivingErrorKey(error.message) } : { ok: true, data: undefined };
}
