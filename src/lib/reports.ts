/**
 * The driving school's reports for the Galmee report screen: fees collected in a period and
 * installments falling due in a period (what is still owed on them). The kit fetches
 * `from(view).select().gte().lt().order().limit()`; here each "view" name is a small runner
 * that does the real query and hands back flat rows with the student's name. RLS does the
 * tenant filtering, as everywhere else.
 */

import { dayOf, type ReportClient, type ReportDef, type ReportRow } from "@/lib/galmee/report";

export type Range = { from: string; to: string };
type RunnerResult = { data: ReportRow[] | null; error: { message: string } | null };
/** Runs one report query. `range` is null when the kit did not filter by date. */
export type SourceRunner = (range: Range | null, limit: number) => PromiseLike<RunnerResult>;

/** A ReportClient over named runners, so the kit's fetcher (cache, stale copy, row cap) is reused as is. */
export function runnerClient(runners: Record<string, SourceRunner>): ReportClient {
  return {
    from(view: string) {
      const run = runners[view];
      const range: Partial<Range> = {};
      const filter = {
        gte(_c: string, v: string) {
          range.from = v;
          return filter;
        },
        lt(_c: string, v: string) {
          range.to = v;
          return filter;
        },
        order() {
          return filter;
        },
        limit(n: number): PromiseLike<RunnerResult> {
          if (!run) return Promise.resolve({ data: null, error: { message: `unknown_report_source:${view}` } });
          const r = range.from && range.to ? { from: range.from, to: range.to } : null;
          return run(r, n);
        },
      };
      return { select: () => filter };
    },
    rpc(fn: string) {
      return { limit: () => Promise.resolve({ data: null, error: { message: `unknown_report_source:${fn}` } }) };
    },
  };
}

/**
 * The Addis Ababa days a UTC range covers, for `date` columns: `fromDay <= d < toDay`.
 * The kit's `to` is exclusive, so its day is the first day after the period.
 */
export function dayRange(range: Range): { fromDay: string; toDay: string } {
  return { fromDay: dayOf(range.from), toDay: dayOf(range.to) };
}

/** Enrollment ids in chunks small enough for a PostgREST `in` filter in the URL. */
export function chunks<T>(items: T[], size = 150): T[][] {
  const out: T[][] = [];
  for (let i = 0; i < items.length; i += size) out.push(items.slice(i, i + size));
  return out;
}

const num = (v: unknown) => {
  const n = typeof v === "number" ? v : Number(v);
  return Number.isFinite(n) ? n : 0;
};
const cents = (n: number) => Math.round(n * 100) / 100;

export type StudentName = { id: string; student_name: string | null; student_phone?: string | null; course_name?: string | null };
type Names = Map<string, StudentName>;

/** One fee payment with the student's name and course. */
export function collectionRow(
  r: { id: string; enrollment_id: string; created_at: string; amount: unknown; method: string; reference?: string | null },
  names: Names,
  methodLabel: (method: string) => string = (m) => m,
): ReportRow {
  const s = names.get(r.enrollment_id);
  return {
    id: r.id,
    created_at: r.created_at,
    student: s?.student_name ?? "",
    course: s?.course_name ?? "",
    amount: num(r.amount),
    method: methodLabel(r.method),
    reference: r.reference ?? "",
  };
}

/** One installment due in the period: what was due, what is paid, what is still owed. */
export function installmentRow(
  r: { id: string; enrollment_id: string; seq: number; due_on: string; amount: unknown; paid: unknown },
  names: Names,
): ReportRow {
  const s = names.get(r.enrollment_id);
  const amount = num(r.amount);
  const paid = num(r.paid);
  return {
    id: r.id,
    due_on: r.due_on,
    student: s?.student_name ?? "",
    phone: s?.student_phone ?? "",
    seq: r.seq,
    amount,
    paid,
    owed: cents(Math.max(amount - paid, 0)),
  };
}

const L = (en: string, am: string, om: string) => ({ en, am, om });
const STUDENT = { key: "student", label: L("Student", "ተማሪ", "Barataa") } as const;

export const SOURCES = { collections: "dr:collections", due: "dr:due" } as const;

export const DRIVING_REPORTS: ReportDef[] = [
  {
    key: "collections",
    title: L("Fees collected", "የተሰበሰበ ክፍያ", "Kaffaltii walitti qabame"),
    source: { view: SOURCES.collections },
    tiles: [
      { key: "amount", label: L("Collected", "የተሰበሰበ", "Kan walitti qabame"), agg: "sum", col: "amount", money: true },
      { key: "count", label: L("Payments", "ክፍያዎች", "Kaffaltii"), agg: "count" },
      { key: "avg", label: L("Average", "አማካይ", "Giddugaleessa"), agg: "avg", col: "amount", money: true },
    ],
    columns: [
      { key: "created_at", label: L("Date", "ቀን", "Guyyaa"), eth_date: true },
      STUDENT,
      { key: "course", label: L("Course", "ኮርስ", "Koorsii") },
      { key: "amount", label: L("Amount", "መጠን", "Hanga"), money: true },
      { key: "method", label: L("Paid by", "የተከፈለበት", "Kan ittiin kaffalame") },
      { key: "reference", label: L("Reference", "ማጣቀሻ", "Ragaa") },
    ],
  },
  {
    key: "due",
    title: L("Installments due", "የሚደርሱ ክፍያዎች", "Qoodama kaffaltii ga'an"),
    source: { view: SOURCES.due },
    dateCol: "due_on",
    tiles: [
      { key: "owed", label: L("Still owed", "ያልተከፈለ", "Kan hin kaffalamin"), agg: "sum", col: "owed", money: true },
      { key: "amount", label: L("Falling due", "የሚደርስ", "Kan ga'u"), agg: "sum", col: "amount", money: true },
      { key: "paid", label: L("Already paid", "የተከፈለ", "Kan kaffalame"), agg: "sum", col: "paid", money: true },
      { key: "count", label: L("Installments", "ክፍያዎች", "Qoodama"), agg: "count" },
    ],
    columns: [
      { key: "due_on", label: L("Due", "የሚደርስበት", "Guyyaa ga'u"), eth_date: true },
      STUDENT,
      { key: "phone", label: L("Phone", "ስልክ", "Bilbila") },
      { key: "seq", label: L("No.", "ቁ.", "Lak.") },
      { key: "amount", label: L("Amount", "መጠን", "Hanga"), money: true },
      { key: "paid", label: L("Paid", "የተከፈለ", "Kaffalame"), money: true },
      { key: "owed", label: L("Owed", "ቀሪ", "Hafe"), money: true },
    ],
  },
];
