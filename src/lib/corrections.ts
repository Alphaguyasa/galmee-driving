/** Putting right what was recorded wrong or has changed on one student: payments, exam dates, stopping, extra lessons. */

/** Ready reasons; "other" is typed. The words are stored as chosen, in the language of the screen. */
export const CANCEL_REASONS = ["wrongStudent", "wrongAmount", "twice", "other"] as const;
export const STOP_REASONS = ["moved", "money", "time", "otherSchool", "other"] as const;

/** The data API's "no such table", "no such function" and "no such column": the database part is not there yet. */
const MISSING = new Set(["PGRST205", "PGRST202", "PGRST200", "42P01", "42883", "42703"]);
export const isMissing = (error: { code?: string | null } | null | undefined): boolean => MISSING.has(error?.code ?? "");

export type Cancellation = { paymentId: string; enrollmentId: string; amount: number; method: string; reason: string; at: string };

/** A cancellation is taken out of the money of its own day, from the person who had recorded the payment. */
export function cancelledAsMoney(rows: readonly Cancellation[], recordedBy: ReadonlyMap<string, string | null>) {
  return rows.map((c) => ({ userId: recordedBy.get(c.paymentId) ?? null, amount: -c.amount, method: c.method, current: true }));
}
