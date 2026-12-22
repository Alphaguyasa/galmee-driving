import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { getLocale, getTranslations } from "next-intl/server";
import { ChevronLeft } from "lucide-react";
import { ExamPack } from "@/components/galmee/exam-pack";
import { PrintReceiptButton } from "@/components/galmee/print-receipt-button";
import type { Locale } from "@/i18n/config";
import { addisDay } from "@/lib/addis-time";
import { formatEthiopianDate } from "@/lib/ethiopian-date";
import { cn } from "@/lib/utils";
import { getExamBatch } from "@/server/dal/exam-readiness";
import { getSession } from "@/server/dal/session";
import { uuidParam } from "@/server/validation";

const PACK_ID = "exam-pack";
const PARTS = ["all", "manifest", "covers"] as const;

/** The exam-day pack: the list the registrar holds at the office and a cover sheet per student, on A4. */
export default async function ExamPackPage({ params, searchParams }: { params: Promise<{ id: string }>; searchParams: Promise<{ parts?: string }> }) {
  const [{ id }, sp] = await Promise.all([params, searchParams]);
  if (!uuidParam.safeParse(id).success) notFound();
  const parts = PARTS.find((p) => p === sp.parts) ?? "all";
  const [t, tExams, locale, batch, { tenant }] = await Promise.all([
    getTranslations("readiness"), getTranslations("exams"), getLocale() as Promise<Locale>, getExamBatch(id), getSession(),
  ]);
  if (!batch) notFound();
  if (batch.students.length === 0) redirect(`/exams/${id}`);

  return (
    <div className="grid grid-cols-1 gap-4 print:block">
      <div className="grid gap-3 print:hidden">
        <Link href={`/exams/${id}`} className="inline-flex min-h-11 items-center gap-1 text-sm text-muted-foreground"><ChevronLeft className="size-4" aria-hidden />{formatEthiopianDate(batch.examOn, locale)}</Link>
        <h1 className="text-[1.5625rem] leading-tight font-bold">{t("packTitle")}</h1>
        <nav aria-label={t("packParts")} className="flex flex-wrap gap-2">
          {PARTS.map((p) => (
            <Link
              key={p}
              href={p === "all" ? `/exams/${id}/pack` : `/exams/${id}/pack?parts=${p}`}
              replace
              aria-current={p === parts ? "page" : undefined}
              className={cn("inline-flex min-h-11 items-center rounded-md border px-3 text-sm font-semibold", p === parts ? "bg-primary text-primary-foreground" : "bg-card")}
            >
              {t(`parts.${p}`)}
            </Link>
          ))}
        </nav>
        <p className="text-sm text-muted-foreground">{t("packHint")}</p>
        <div><PrintReceiptButton targetId={PACK_ID} label={t("print")} /></div>
      </div>
      <ExamPack
        id={PACK_ID}
        parts={parts}
        className="min-w-0 rounded-md border print:rounded-none print:border-0"
        lang={locale}
        school={{ name: tenant.name }}
        examLabel={tExams(`kinds.${batch.kind}`)}
        examDay={batch.examOn}
        office={batch.place}
        printedDay={addisDay()}
        requirements={batch.requirements}
        students={batch.students.map((s) => ({
          id: s.examId, name: s.name, birthDay: s.birthOn, licenseClass: s.licenceClass, nationalId: s.nationalId, phone: s.phone, cells: s.cells ?? {}, documentsAttached: s.papers,
        }))}
      />
    </div>
  );
}
