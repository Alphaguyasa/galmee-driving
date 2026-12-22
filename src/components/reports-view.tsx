"use client";

import { useMemo } from "react";
import { useTranslations } from "next-intl";
import type { SupabaseClient } from "@supabase/supabase-js";
import { ExportCsvButton } from "@/components/galmee/export-csv-button";
import { ReportScreen } from "@/components/galmee/report-screen";
import { SummaryPrintButton } from "@/components/galmee/summary-print-button";
import { createReportFetcher, type ReportRow } from "@/lib/galmee/report";
import {
  collectionRow,
  completeLessons,
  dayRange,
  DRIVING_REPORTS,
  installmentRow,
  instructorLessonRows,
  instructorPassRows,
  runnerClient,
  SOURCES,
  vehicleRows,
  type Range,
  type SourceRunner,
  type StudentName,
} from "@/lib/reports";
import { readByIds, readPages } from "@/lib/read-pages";
import { createClient } from "@/lib/supabase/client";

const fail = (message: string) => ({ data: null, error: { message } });

type CancelRow = { id: string; enrollment_id: string; created_at: string; amount: number | string; method: string; reason: string };
type Client = ReturnType<typeof createClient>;
type Student = StudentName & { status: string };

/** Names, phones and courses for the students on a report (flat view, no embeds). */
async function studentNames(supabase: Client, ids: string[]): Promise<Map<string, Student>> {
  const rows = await readByIds([...new Set(ids)], (some, a, b) =>
    supabase.from("dr_student_board").select("id, student_name, student_phone, course_name, status").in("id", some).order("id").range(a, b),
  );
  return new Map(rows.flatMap((s) => (s.id ? [[s.id, s as Student]] : [])));
}

/** Most lessons read for one report: about 60 cars working every day of a year. */
const LESSON_CAP = 100_000;

/** Turns a runner that throws into the kit's data-or-error answer; a report without a period is refused. */
function guarded(run: (range: Range, limit: number) => Promise<ReportRow[]>): SourceRunner {
  return async (range, limit) => {
    if (!range) return fail("range_required");
    try {
      return { data: await run(range, limit), error: null };
    } catch (e) {
      return fail(e instanceof Error ? e.message : "report_failed");
    }
  };
}

/**
 * The reports screen: fees, installments, instructors, vehicles and exam results, over the Galmee period
 * picker (Ethiopian months included). Rows come straight from Supabase with the user's
 * session (RLS keeps them to this school); offline, the last loaded copy shows with a
 * "saved copy" badge.
 */
export function ReportsView({ lang, today, tenantName, hasCancellations }: { lang: string; today: string; tenantName: string; /** Whether this database can cancel a payment. */ hasCancellations: boolean }) {
  const tFix = useTranslations("corrections");
  const tm = useTranslations("methods");
  const fetcher = useMemo(() => {
    const supabase = createClient();
    const lessonsBetween = (from: string, to: string) =>
      readPages(
        (a, b) =>
          supabase
            .from("dr_lesson_board")
            .select("id, enrollment_id, instructor_id, instructor_name, vehicle_id, vehicle_plate, starts_at, ends_at, status")
            .gte("starts_at", from).lt("starts_at", to)
            .order("starts_at").order("id").range(a, b),
        LESSON_CAP,
      );
    const runners: Record<string, SourceRunner> = {
      [SOURCES.collections]: guarded(async (range, limit) => {
        const { rows } = await readPages(
          (a, b) =>
            supabase
              .from("dr_payments")
              .select("id, enrollment_id, created_at, amount, method, reference")
              .gte("created_at", range.from).lt("created_at", range.to)
              .order("created_at").order("id").range(a, b),
          limit,
        );
        // A cancelled payment is taken out again on the day it was cancelled, on a line of its own.
        const { rows: cancelled } = hasCancellations
          ? await readPages<CancelRow>(async (a, b) => {
              const { data, error } = await (supabase as unknown as SupabaseClient)
                .from("dr_payment_cancellations")
                .select("id, enrollment_id, created_at, amount, method, reason")
                .gte("created_at", range.from).lt("created_at", range.to)
                .order("created_at").order("id").range(a, b);
              return { data: data as CancelRow[] | null, error };
            }, limit)
          : { rows: [] };
        const all = [...rows, ...cancelled.map((c) => ({ ...c, amount: -Number(c.amount), reference: `${tFix("cancelled")}: ${c.reason}` }))].sort((a, b) => a.created_at.localeCompare(b.created_at));
        const names = await studentNames(supabase, all.map((r) => r.enrollment_id));
        return all.map((r) => collectionRow(r, names, (m) => (tm.has(m) ? tm(m) : m)));
      }),
      [SOURCES.due]: guarded(async (range, limit) => {
        const { fromDay, toDay } = dayRange(range);
        const { rows } = await readPages(
          (a, b) =>
            supabase
              .from("dr_installments")
              .select("id, enrollment_id, seq, due_on, amount, paid")
              .gte("due_on", fromDay).lt("due_on", toDay)
              .order("due_on").order("seq").order("id").range(a, b),
          limit,
        );
        const names = await studentNames(supabase, rows.map((r) => r.enrollment_id));
        // A withdrawn student will not pay the rest; their installments are not "due".
        return rows.filter((r) => names.get(r.enrollment_id)?.status !== "withdrawn").map((r) => installmentRow(r, names));
      }),
      // The next three add lessons up, so every lesson of the period is read, not only the kit's row cap.
      [SOURCES.instructorLessons]: guarded(async (range) => instructorLessonRows(completeLessons((await lessonsBetween(range.from, range.to)).rows))),
      [SOURCES.vehicles]: guarded(async (range) => {
        const [{ rows }, cars] = await Promise.all([
          lessonsBetween(range.from, range.to),
          supabase.from("dr_vehicles").select("id, plate, label").eq("active", true).order("plate"),
        ]);
        if (cars.error) throw new Error(cars.error.message);
        return vehicleRows(rows, cars.data, range.from);
      }),
      [SOURCES.passRate]: guarded(async (range, limit) => {
        const { fromDay, toDay } = dayRange(range);
        const { rows: exams } = await readPages(
          (a, b) =>
            supabase
              .from("dr_exams")
              .select("id, enrollment_id, exam_on, kind, result")
              .gte("exam_on", fromDay).lt("exam_on", toDay)
              .order("exam_on").order("id").range(a, b),
          limit,
        );
        const lessons = await readByIds([...new Set(exams.map((x) => x.enrollment_id))], (ids, a, b) =>
          supabase
            .from("dr_lesson_board")
            .select("id, enrollment_id, instructor_id, instructor_name, starts_at, ends_at, status")
            .in("enrollment_id", ids).eq("status", "attended")
            .order("id").range(a, b),
        );
        return instructorPassRows(exams, completeLessons(lessons));
      }),
    };
    return createReportFetcher(runnerClient(runners));
  }, [tm, tFix, hasCancellations]);

  return (
    <ReportScreen
      defs={DRIVING_REPORTS}
      lang={lang}
      today={today}
      fetcher={fetcher}
      initial={{ kind: "month" }}
      actions={({ def, period, rows }) => (
        <>
          <SummaryPrintButton def={def} period={period} rows={rows} lang={lang} tenant={{ name: tenantName }} />
          <ExportCsvButton def={def} period={period} rows={rows} lang={lang} filenameBase="galmee-driving" />
        </>
      )}
    />
  );
}
