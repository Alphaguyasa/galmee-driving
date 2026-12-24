import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { getTranslations } from "next-intl/server";
import { ChevronLeft } from "lucide-react";
import { PaperLang } from "@/components/driving/paper-lang";
import { PrintButton } from "@/components/driving/print-button";
import { addisDay } from "@/lib/addis-time";
import { formatEthiopianDate } from "@/lib/ethiopian-date";
import { getPaperLocale } from "@/lib/paper-locale";
import { getCourseOf, getStudent } from "@/server/dal/driving";
import { getSession } from "@/server/dal/session";
import { uuidParam } from "@/server/validation";

/** A letter that says what training the student had here, to sign and stamp. Owner and manager. */
export default async function TrainingLetterPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  if (!uuidParam.safeParse(id).success) notFound();
  const { profile, tenant } = await getSession();
  if (profile.role === "staff") redirect(`/students/${id}`);
  const locale = await getPaperLocale();
  const [card, course, screen, t, tExams] = await Promise.all([
    getStudent(id),
    getCourseOf(id),
    getTranslations("training"),
    getTranslations({ locale, namespace: "training" }),
    getTranslations({ locale, namespace: "exams" }),
  ]);
  // Nothing to confirm before the first lesson.
  if (!card || card.student.lessons_attended === 0) notFound();
  const s = card.student;
  const date = (d: string) => formatEthiopianDate(d, locale);
  const complete = s.lessons_attended >= s.lessons_total;
  const attended = card.lessons.filter((l) => l.status === "attended");
  const last = attended.map((l) => addisDay(l.starts_at)).sort().at(-1) ?? null;
  const facts: [string, string][] = [
    [t("course"), s.course_name],
    ...(course.licenceClass ? [[t("licenceClass"), course.licenceClass] as [string, string]] : []),
    [t("started"), date(s.start_on)],
    ...(last ? [[t("lastLesson"), date(last)] as [string, string]] : []),
    [t("lessons"), t("lessonsValue", { done: s.lessons_attended, total: s.lessons_total })],
    ...(course.lessonMinutes ? [[t("hours"), t("hoursValue", { hours: Math.round((s.lessons_attended * course.lessonMinutes) / 6) / 10 })] as [string, string]] : []),
    ...(card.nationalId ? [[t("nationalId"), card.nationalId] as [string, string]] : []),
    ...card.exams.filter((x) => x.result === "passed").map((x): [string, string] => [tExams(`kinds.${x.kind}`), t("passedOn", { date: date(x.examOn) })]),
  ];

  return (
    <div className="grid max-w-2xl grid-cols-1 gap-4">
      <Link href={`/students/${id}`} className="inline-flex min-h-11 w-fit items-center gap-1 text-sm font-medium text-primary print:hidden">
        <ChevronLeft className="size-4" aria-hidden />
        {s.student_name}
      </Link>
      <PaperLang lang={locale} />
      <article lang={locale} className="grid gap-6 rounded-md border bg-card p-4 md:p-8 print:border-0 print:p-14">
        <header className="flex flex-wrap items-baseline justify-between gap-2 border-b pb-3">
          <p className="text-xl font-bold break-words">{tenant.name}</p>
          <p className="num text-sm">{date(addisDay())}</p>
        </header>
        <h1 className="text-center text-xl font-bold">{t("title")}</h1>
        <p className="text-lg">{t(complete ? "bodyDone" : "bodySoFar", { name: s.student_name, school: tenant.name })}</p>
        <dl className="grid gap-x-6 gap-y-3 sm:grid-cols-2 print:grid-cols-2">
          {facts.map(([label, value]) => (
            <div key={label} className="grid gap-0.5">
              <dt className="text-sm text-muted-foreground">{label}</dt>
              <dd className="font-semibold break-words">{value}</dd>
            </div>
          ))}
        </dl>
        <p className="text-sm">{t("notLicence")}</p>
        <div className="grid grid-cols-2 gap-8 pt-14">
          <p className="border-t border-foreground pt-1 text-sm">{t("signature")}</p>
          <p className="border-t border-foreground pt-1 text-sm">{t("stamp")}</p>
        </div>
      </article>
      <PrintButton label={screen("print")} />
    </div>
  );
}
