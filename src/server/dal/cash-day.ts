import "server-only";
import { cashDay, type CashDay } from "@/lib/galmee/cash-day";
import { readPages } from "@/lib/read-pages";
import { addDays } from "@/lib/addis-time";
import { createClient } from "@/lib/supabase/server";
import { cancelledAsMoney } from "@/lib/corrections";
import { listCancellations } from "./corrections";
import { getSession } from "./session";

/** Every payment recorded on one day (Addis Ababa). Staff get only what they took in themselves (`mine`: their name). */
export async function getCashDay(day: string): Promise<{ cash: CashDay; names: Map<string, string>; mine: string | null }> {
  const { profile, userId } = await getSession();
  const mineOnly = profile.role !== "owner" && profile.role !== "manager";
  const supabase = await createClient();
  const { rows, capped } = await readPages((from, to) => {
    let query = supabase
      .from("payments")
      .select("id, user_id, amount, method")
      .gte("created_at", `${day}T00:00:00+03:00`)
      .lt("created_at", `${addDays(day, 1)}T00:00:00+03:00`);
    if (mineOnly) query = query.eq("user_id", userId);
    return query.order("id").range(from, to);
  }, 20_000);
  // A total with payments missing would be a wrong number shown as a right one.
  if (capped) throw new Error("cash_day_too_many_payments");
  const cancelled = await listCancellations(`${day}T00:00:00+03:00`, `${addDays(day, 1)}T00:00:00+03:00`);
  const taken = cancelledAsMoney(cancelled.rows, cancelled.recordedBy).filter((c) => !mineOnly || c.userId === userId);
  // read-ok: only the names beside the figures; a line without one stays right.
  const { data: people } = await supabase.from("profiles").select("user_id, full_name");
  return {
    // Every payment is for a course; there are no old balances kept apart from it.
    // A payment cancelled today is taken out of the money of whoever had recorded it; the count stays the payments taken.
    cash: { ...cashDay([...rows.map((p) => ({ userId: p.user_id, amount: Number(p.amount), method: p.method, current: true })), ...taken]), count: rows.length },
    names: new Map((people ?? []).map((p) => [p.user_id, p.full_name])),
    mine: mineOnly ? profile.fullName : null,
  };
}
