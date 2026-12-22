import Link from "next/link";
import { notFound } from "next/navigation";
import { getLocale, getTranslations } from "next-intl/server";
import { ChevronLeft, GraduationCap, Printer } from "lucide-react";
import { ReadinessBadge } from "@/components/driving/readiness-badge";
import { ReadinessChips } from "@/components/driving/readiness-chips";
import { RemindForm } from "@/components/driving/remind-form";
import { EmptyState } from "@/components/galmee/empty-state";
import { buttonVariants } from "@/components/ui/button";
import type { Locale } from "@/i18n/config";
import { addisDay } from "@/lib/addis-time";
import { daysBetween, formatEthiopianDate } from "@/lib/ethiopian-date";
import { canRemind, missingCount } from "@/lib/exam-readiness";
import { requirementName } from "@/lib/galmee/exam-pack";
import { getExamBatch } from "@/server/dal/exam-readiness";
import { getSession } from "@/server/dal/session";
import { uuidParam } from "@/server/validation";

const MISSING = { state: "missing", note: null, reason: null } as const;

/** Who is ready for one exam day: every student against the office's list, reminders and the print pack. */
export default async function ExamDayPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  if (!uuidParam.safeParse(id).success) notFound();
  const [t, tExams, locale, batch, { profile }] = await Promise.all([
    getTranslations("readiness"), getTranslations("exams"), getLocale() as Promise<Locale>, getExamBatch(id), getSession(),
  ]);
  if (!batch) notFound();
  const today = addisDay();
  const { requirements } = batch;
  const students = batch.students.map((s) => ({ ...s, missing: missingCount(s.cells, requirements) }));
  const ready = students.filter((s) => s.missing === 0).length;
  const remind = students.filter((s) => canRemind({ ...s, examOn: batch.examOn }, today)).map((s) => s.examId);
  const days = daysBetween(batch.examOn, today);
  const canManage = profile.role !== "staff";

  return (
    <div className="grid max-w-2xl gap-5">
      <div className="grid gap-1">
        <Link href="/exams" className="inline-flex min-h-11 items-center gap-1 text-sm text-muted-foreground"><ChevronLeft className="size-4" aria-hidden />{tExams("title")}</Link>
        <h1 className="num text-[1.5625rem] leading-tight font-bold">{formatEthiopianDate(batch.examOn, locale)}</h1>
        <p>{[tExams(`kinds.${batch.kind}`), batch.place, days < 0 ? null : tExams("inDays", { days })].filter(Boolean).join(" · ")}</p>
      </div>

      {students.length === 0 ? (
        <EmptyState icon={GraduationCap} message={t("allDone")} />
      ) : (
        <>
          <p className="num text-lg font-semibold">{t("readyOf", { ready, all: students.length })}</p>
          <div className="grid gap-3">
            <Link href={`/exams/${id}/pack`} className={buttonVariants({ size: "lg" })}><Printer aria-hidden className="size-5" />{t("printPack")}</Link>
            {canManage ? <RemindForm exams={remind} /> : null}
          </div>
          {requirements.length === 0 ? <p className="text-muted-foreground">{t("noRequirements")}</p> : null}
          <ul className="grid gap-3">
            {students.map((s) => (
              <li key={s.examId} className="grid gap-3 rounded-md border bg-card p-3">
                <div className="flex items-start justify-between gap-3">
                  <Link href={`/students/${s.enrollmentId}`} className="inline-flex min-h-11 min-w-0 items-center font-semibold break-words underline-offset-4 hover:underline">{s.name}</Link>
                  <ReadinessBadge missing={s.missing} />
                </div>
                <ReadinessChips
                  exam={s.examId}
                  enrollment={s.enrollmentId}
                  student={s.name}
                  items={requirements.map((r) => ({
                    requirement: r.id, name: requirementName(r, locale), kind: r.kind, documentKind: r.documentKind, computedRule: r.computedRule, cell: s.cells?.[r.id] ?? MISSING,
                  }))}
                />
                {s.reminded ? <p className="text-sm text-muted-foreground">{t("remindedStudent")}</p> : null}
              </li>
            ))}
          </ul>
        </>
      )}
      {canManage ? <Link href="/settings/exam-list" className="inline-flex min-h-11 items-center text-sm font-semibold text-primary underline underline-offset-4">{t("editList")}</Link> : null}
    </div>
  );
}
