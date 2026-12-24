import Link from "next/link";
import { notFound } from "next/navigation";
import { getTranslations } from "next-intl/server";
import { ChevronLeft } from "lucide-react";
import { PaperLang } from "@/components/driving/paper-lang";
import { PrintButton } from "@/components/driving/print-button";
import { addisDay } from "@/lib/addis-time";
import { formatEthiopianDate } from "@/lib/ethiopian-date";
import { formatBirr } from "@/lib/money";
import { getPaperLocale } from "@/lib/paper-locale";
import { getCourseOf, getStudent } from "@/server/dal/driving";
import { getSession } from "@/server/dal/session";
import { uuidParam } from "@/server/validation";

/** What school and student agree on at registration, on paper for both to sign: the course, the fee and when each part is paid. */
export default async function AgreementPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  if (!uuidParam.safeParse(id).success) notFound();
  const locale = await getPaperLocale();
  const [{ tenant }, card, course, screen, t, tTraining] = await Promise.all([
    getSession(),
    getStudent(id),
    getCourseOf(id),
    getTranslations("agreement"),
    getTranslations({ locale, namespace: "agreement" }),
    getTranslations({ locale, namespace: "training" }),
  ]);
  if (!card) notFound();
  const s = card.student;
  const date = (d: string) => formatEthiopianDate(d, locale);
  const birr = (n: number) => formatBirr(n, locale);
  // What was paid down at registration is the part of the fee that is in none of the dated parts.
  const down = Math.round(s.fee * 100 - card.installments.reduce((n, i) => n + i.amount * 100, 0)) / 100;
  const facts: [string, string][] = [
    [t("student"), s.student_name],
    ...(s.student_phone ? [[t("phone"), s.student_phone] as [string, string]] : []),
    ...(card.nationalId ? [[tTraining("nationalId"), card.nationalId] as [string, string]] : []),
    [tTraining("course"), s.course_name],
    ...(course.licenceClass ? [[tTraining("licenceClass"), course.licenceClass] as [string, string]] : []),
    [tTraining("started"), date(s.start_on)],
    [t("lessons"), course.lessonMinutes ? t("lessonsValue", { count: s.lessons_total, minutes: course.lessonMinutes }) : String(s.lessons_total)],
    [t("fee"), birr(s.fee)],
  ];

  return (
    <div className="grid max-w-2xl grid-cols-1 gap-4 print:max-w-none">
      <Link href={`/students/${id}`} className="inline-flex min-h-11 w-fit items-center gap-1 text-sm font-medium text-primary print:hidden">
        <ChevronLeft className="size-4" aria-hidden />
        {s.student_name}
      </Link>
      <PaperLang lang={locale} />
      <article lang={locale} className="grid gap-5 rounded-md border bg-card p-4 md:p-8 print:border-0 print:p-10">
        <header className="flex flex-wrap items-baseline justify-between gap-2 border-b pb-3">
          <p className="text-xl font-bold break-words">{tenant.name}</p>
          <p className="num text-sm">{date(addisDay())}</p>
        </header>
        <h1 className="text-center text-xl font-bold">{t("title")}</h1>
        <dl className="grid gap-x-6 gap-y-3 sm:grid-cols-2 print:grid-cols-2">
          {facts.map(([label, value]) => (
            <div key={label} className="grid gap-0.5">
              <dt className="text-sm text-muted-foreground">{label}</dt>
              <dd className="num font-semibold break-words">{value}</dd>
            </div>
          ))}
        </dl>
        {card.installments.length > 0 || down > 0 ? (
          <section className="grid gap-2" aria-labelledby="parts">
            <h2 id="parts" className="font-bold">{t("parts")}</h2>
            <ul className="num divide-y border-y">
              {down > 0 ? (
                <li className="flex justify-between gap-3 py-2">
                  <span>{t("atRegistration")}</span>
                  <span className="font-semibold whitespace-nowrap">{birr(down)}</span>
                </li>
              ) : null}
              {card.installments.map((i) => (
                <li key={i.id} className="flex justify-between gap-3 py-2">
                  <span>
                    {i.seq}. {date(i.dueOn)}
                  </span>
                  <span className="font-semibold whitespace-nowrap">{birr(i.amount)}</span>
                </li>
              ))}
            </ul>
          </section>
        ) : null}
        <section className="grid gap-2" aria-labelledby="rules">
          <h2 id="rules" className="font-bold">{t("rules")}</h2>
          <p className="text-sm text-muted-foreground print:hidden">{screen("rulesHint")}</p>
          <ol className="ms-5 grid list-decimal gap-1.5 text-sm">
            {(["time", "tell", "papers", "pay", "licence"] as const).map((k) => (
              <li key={k} className="has-[input:not(:checked)]:text-muted-foreground has-[input:not(:checked)]:print:hidden">
                {/* A school that does not hold to a rule unticks it: it is left off the paper. */}
                <label className="flex min-h-11 cursor-pointer items-start gap-3 py-1 print:min-h-0 print:py-0">
                  <input type="checkbox" defaultChecked className="mt-0.5 size-5 shrink-0 accent-primary print:hidden" />
                  <span>{t(`rule.${k}`)}</span>
                </label>
              </li>
            ))}
          </ol>
          <div className="grid gap-7 pt-5" aria-hidden>
            <div className="border-b border-foreground/50" />
            <div className="border-b border-foreground/50" />
          </div>
        </section>
        <div className="grid grid-cols-2 gap-8 pt-12 break-inside-avoid">
          <p className="border-t border-foreground pt-1 text-sm">{t("signStudent")}</p>
          <p className="border-t border-foreground pt-1 text-sm">{t("signSchool")}</p>
        </div>
      </article>
      <PrintButton label={screen("print")} />
    </div>
  );
}
