import Link from "next/link";
import { headers } from "next/headers";
import { getLocale, getTranslations } from "next-intl/server";
import { ChevronLeft } from "lucide-react";
import { ShareTextButton } from "@/components/galmee/share-text-button";
import { RoadSign } from "@/components/theory/road-sign";
import { TheoryPractice } from "@/components/theory/theory-practice";
import { buttonVariants } from "@/components/ui/button";
import type { Locale } from "@/i18n/config";
import { cn } from "@/lib/utils";
import { theoryIsPublic } from "@/lib/theory/enabled";
import { QUESTIONS, TOPICS } from "@/lib/theory/questions";
import { getSession } from "@/server/dal/session";

/** For the teacher: every theory question with its answer and reason, a try-out, and the link for the students. */
export default async function TheoryPage({ searchParams }: { searchParams: Promise<{ try?: string }> }) {
  const [{ tenant }, sp, t, locale, head] = await Promise.all([getSession(), searchParams, getTranslations("theory"), getLocale() as Promise<Locale>, headers()]);
  const trying = sp.try === "1";
  const open = theoryIsPublic();
  const link = `https://${head.get("host") ?? ""}/practice`;

  return (
    <div className="grid max-w-2xl grid-cols-1 gap-5">
      <Link href={trying ? "/theory" : "/exams"} className="inline-flex min-h-11 items-center gap-1 justify-self-start text-sm text-primary print:hidden">
        <ChevronLeft className="size-4" aria-hidden />
        {t(trying ? "allQuestions" : "back")}
      </Link>
      <div className="grid gap-1">
        <h1 className="text-[1.5625rem] leading-tight font-bold">{t("title")}</h1>
        <p className="text-muted-foreground print:hidden">{t(trying ? "intro" : "teacherIntro")}</p>
      </div>
      {trying ? (
        <TheoryPractice lang={locale} />
      ) : (
        <>
          <div className="grid gap-2 rounded-md border bg-card p-4 print:hidden">
            <p>{t(open ? "isOpen" : "notOpen")}</p>
            <div className="flex flex-wrap items-center gap-x-5 gap-y-2">
              <Link href="/theory?try=1" prefetch={false} className={cn(buttonVariants({ size: "lg" }), "h-auto min-h-12 whitespace-normal")}>
                {t("tryIt")}
              </Link>
              {open ? <ShareTextButton lang={locale} label={t("shareLink")} text={t("shareText", { school: tenant.name, link })} /> : null}
            </div>
          </div>
          {TOPICS.map((topic) => (
            <section key={topic} aria-labelledby={`t-${topic}`} className="grid gap-2">
              <h2 id={`t-${topic}`} className="text-lg font-bold">
                {t(`topics.${topic}`)}
              </h2>
              <ol className="grid gap-3">
                {QUESTIONS.filter((q) => q.topic === topic).map((q) => {
                  const [question, right, wrong1, wrong2, why] = q[locale];
                  return (
                    <li key={q.id} className="flex break-inside-avoid gap-3 rounded-md border bg-card p-3">
                      {q.sign ? <RoadSign sign={q.sign} label={t("signPicture")} className="size-16 shrink-0" /> : null}
                      <div className="grid min-w-0 gap-1 text-sm">
                        <p className="text-base font-semibold break-words">{question}</p>
                        <p className="font-semibold break-words text-money-in">{t("rightAnswer", { answer: right })}</p>
                        <p className="break-words text-muted-foreground">
                          {wrong1} · {wrong2}
                        </p>
                        <p className="break-words">{why}</p>
                      </div>
                    </li>
                  );
                })}
              </ol>
            </section>
          ))}
        </>
      )}
    </div>
  );
}
