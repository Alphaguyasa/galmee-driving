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
import { listExamGaps } from "@/server/dal/exam-gaps";
import { listRequirements, readReadiness } from "@/server/dal/exam-readiness";

const GAPS_SHOWN = 50;

/** Exams still waiting, by the day, kind and place the students go to together. */
export default async function ExamsPage() {
  const [t, tReady, tTheory, locale, exams, gaps] = await Promise.all([getTranslations("exams"), getTranslations("readiness"), getTranslations("theory"), getLocale() as Promise<Locale>, listUpcomingExams(), listExamGaps(addisDay())]);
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
      {gaps.retakes.length > 0 ? (
        <section aria-labelledby="retakes" className="grid gap-2">
          <h2 id="retakes" className="text-lg font-semibold">{t("retakes", { count: gaps.retakes.length })}</h2>
          <p className="text-sm text-muted-foreground">{t("retakesHint")}</p>
          <ListSheet>
            {gaps.retakes.slice(0, GAPS_SHOWN).map((r) => (
              <ListRow
                key={`${r.id}${r.kind}`}
                href={`/students/${r.id}#exams`}
                prefetch={false}
                title={r.name}
                sub={[t(`kinds.${r.kind}`), t("failedOn", { date: formatEthiopianDate(r.failedOn, locale, { withEra: false }) }), r.times > 1 ? t("times", { count: r.times }) : null].filter(Boolean).join(" · ")}
              />
            ))}
          </ListSheet>
        </section>
      ) : null}
      {gaps.unsent.length > 0 ? (
        <section aria-labelledby="unsent" className="grid gap-2">
          <h2 id="unsent" className="text-lg font-semibold">{t("unsent", { count: gaps.unsent.length })}</h2>
          <p className="text-sm text-muted-foreground">{t("unsentHint")}</p>
          <ListSheet>
            {gaps.unsent.slice(0, GAPS_SHOWN).map((s) => (
              <ListRow key={s.id} href={`/students/${s.id}#exams`} prefetch={false} title={s.name} sub={s.phone ?? undefined} />
            ))}
          </ListSheet>
        </section>
      ) : null}
    </div>
  );
}
