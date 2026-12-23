import Link from "next/link";
import { getLocale, getTranslations } from "next-intl/server";
import { ClipboardList, GraduationCap, Signpost } from "lucide-react";
import { ReadinessBadge } from "@/components/driving/readiness-badge";
import { EmptyState } from "@/components/galmee/empty-state";
import { ListRow, ListSheet } from "@/components/galmee/list-row";
import { buttonVariants } from "@/components/ui/button";
import type { Locale } from "@/i18n/config";
import { addisDay } from "@/lib/addis-time";
import { daysBetween, formatEthiopianDate } from "@/lib/ethiopian-date";
import { batchExams, missingCount } from "@/lib/exam-readiness";
import { cn } from "@/lib/utils";
import { listUpcomingExams } from "@/server/dal/driving";
import { listRequirements, readReadiness } from "@/server/dal/exam-readiness";

/** Exams still waiting, by the day, kind and place the students go to together. */
export default async function ExamsPage() {
  const [t, tReady, tTheory, locale, exams] = await Promise.all([getTranslations("exams"), getTranslations("readiness"), getTranslations("theory"), getLocale() as Promise<Locale>, listUpcomingExams()]);
  const [cells, all] = exams.length ? await Promise.all([readReadiness(exams.map((x) => x.id)), listRequirements()]) : [new Map(), []];
  const requirements = all.filter((r) => r.active);
  const today = addisDay();
  return (
    <div className="grid max-w-2xl gap-6">
      <div className="grid gap-2">
        <h1 className="text-[1.5625rem] leading-tight font-bold">{t("title")}</h1>
        <Link href="/theory" className="inline-flex min-h-11 items-center gap-2 justify-self-start font-medium text-primary underline-offset-4 hover:underline">
          <Signpost className="size-5 shrink-0" aria-hidden />
          {tTheory("link")}
        </Link>
      </div>
      {exams.length === 0 ? <EmptyState icon={GraduationCap} message={t("empty")} /> : null}
      {batchExams(exams).map((b) => {
        const days = daysBetween(b.examOn, today);
        const rows = b.exams.map((x) => ({ ...x, missing: missingCount(cells.get(x.id), requirements) }));
        const ready = rows.filter((x) => x.missing === 0).length;
        return (
          <section key={b.key} aria-labelledby={`exam-${b.exams[0].id}`} className="grid gap-2">
            <div className="flex items-baseline justify-between gap-3">
              <h2 id={`exam-${b.exams[0].id}`} className="num min-w-0 text-lg font-semibold text-exam">
                {formatEthiopianDate(b.examOn, locale, { withEra: false })}
              </h2>
              <span className={cn("shrink-0 text-sm", days < 0 ? "font-medium text-owed" : "text-muted-foreground")}>{days < 0 ? t("needsResult") : t("inDays", { days })}</span>
            </div>
            <p className="text-sm">
              {[t(`kinds.${b.kind}`), b.place, tReady("readyOf", { ready, all: rows.length })].filter(Boolean).join(" · ")}
            </p>
            <ListSheet>
              {rows.map((x) => (
                <ListRow key={x.id} href={`/students/${x.enrollmentId}`} title={x.studentName} right={<ReadinessBadge missing={x.missing} />} />
              ))}
            </ListSheet>
            <Link href={`/exams/${b.exams[0].id}`} className={cn(buttonVariants({ variant: "outline" }), "justify-self-start")}>
              <ClipboardList aria-hidden className="size-5" />
              {tReady("openList")}
            </Link>
          </section>
        );
      })}
    </div>
  );
}
