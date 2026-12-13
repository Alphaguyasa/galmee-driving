"use client";

import { useMemo } from "react";
import { useTranslations } from "next-intl";
import { ExportCsvButton } from "@/components/galmee/export-csv-button";
import { ReportScreen } from "@/components/galmee/report-screen";
import { SummaryPrintButton } from "@/components/galmee/summary-print-button";
import { createReportFetcher } from "@/lib/galmee/report";
import {
  chunks,
  collectionRow,
  completeLessons,
  dayRange,
  DRIVING_REPORTS,
  installmentRow,
  instructorLessonRows,
  instructorPassRows,
  runnerClient,
  SOURCES,
  type SourceRunner,
  type StudentName,
} from "@/lib/reports";
import { createClient } from "@/lib/supabase/client";

const fail = (message: string) => ({ data: null, error: { message } });

type Client = ReturnType<typeof createClient>;
type Student = StudentName & { status: string };

/** Names, phones and courses for the students on a report (flat view, no embeds). */
async function studentNames(supabase: Client, ids: string[]): Promise<Map<string, Student> | null> {
  const names = new Map<string, Student>();
  for (const part of chunks([...new Set(ids)])) {
    const { data, error } = await supabase
      .from("dr_student_board")
      .select("id, student_name, student_phone, course_name, status")
      .in("id", part);
    if (error) return null;
    for (const s of data) if (s.id) names.set(s.id, s as Student);
  }
  return names;
}

/**
 * The reports screen: fees collected and installments falling due, over the Galmee period
 * picker (Ethiopian months included). Rows come straight from Supabase with the user's
 * session (RLS keeps them to this school); offline, the last loaded copy shows with a
 * "saved copy" badge.
 */
export function ReportsView({ lang, today, tenantName }: { lang: string; today: string; tenantName: string }) {
  const tm = useTranslations("methods");
  const fetcher = useMemo(() => {
    const supabase = createClient();
    const runners: Record<string, SourceRunner> = {
      [SOURCES.collections]: async (range, limit) => {
        if (!range) return fail("range_required");
        const { data, error } = await supabase
          .from("dr_payments")
          .select("id, enrollment_id, created_at, amount, method, reference")
          .gte("created_at", range.from)
          .lt("created_at", range.to)
          .order("created_at")
          .limit(limit);
        if (error) return fail(error.message);
        const names = await studentNames(supabase, data.map((r) => r.enrollment_id));
        if (!names) return fail("names_failed");
        return { data: data.map((r) => collectionRow(r, names, (m) => (tm.has(m) ? tm(m) : m))), error: null };
      },
      [SOURCES.due]: async (range, limit) => {
        if (!range) return fail("range_required");
        const { fromDay, toDay } = dayRange(range);
        const { data, error } = await supabase
          .from("dr_installments")
          .select("id, enrollment_id, seq, due_on, amount, paid")
          .gte("due_on", fromDay)
          .lt("due_on", toDay)
          .order("due_on")
          .order("seq")
          .limit(limit);
        if (error) return fail(error.message);
        const names = await studentNames(supabase, data.map((r) => r.enrollment_id));
        if (!names) return fail("names_failed");
        // A withdrawn student will not pay the rest; their installments are not "due".
        const live = data.filter((r) => names.get(r.enrollment_id)?.status !== "withdrawn");
        return { data: live.map((r) => installmentRow(r, names)), error: null };
      },
      [SOURCES.instructorLessons]: async (range, limit) => {
        if (!range) return fail("range_required");
        const { data, error } = await supabase
          .from("dr_lesson_board")
          .select("enrollment_id, instructor_id, instructor_name, starts_at, ends_at, status")
          .gte("starts_at", range.from)
          .lt("starts_at", range.to)
          .order("starts_at")
          .limit(limit);
        if (error) return fail(error.message);
        return { data: instructorLessonRows(completeLessons(data)), error: null };
      },
      [SOURCES.passRate]: async (range, limit) => {
        if (!range) return fail("range_required");
        const { fromDay, toDay } = dayRange(range);
        const { data: exams, error } = await supabase
          .from("dr_exams")
          .select("id, enrollment_id, exam_on, kind, result")
          .gte("exam_on", fromDay)
          .lt("exam_on", toDay)
          .order("exam_on")
          .limit(limit);
        if (error) return fail(error.message);
        const lessons = [];
        for (const part of chunks([...new Set(exams.map((x) => x.enrollment_id))])) {
          const res = await supabase
            .from("dr_lesson_board")
            .select("enrollment_id, instructor_id, instructor_name, starts_at, ends_at, status")
            .in("enrollment_id", part)
            .eq("status", "attended")
            .limit(5000);
          if (res.error) return fail(res.error.message);
          lessons.push(...completeLessons(res.data));
        }
        return { data: instructorPassRows(exams, lessons), error: null };
      },
    };
    return createReportFetcher(runnerClient(runners));
  }, [tm]);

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
