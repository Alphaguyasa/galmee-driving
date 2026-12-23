import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { getLocale, getTranslations } from "next-intl/server";
import { GalmeeWordmark } from "@/components/galmee/brand";
import { LanguageSwitcher } from "@/components/language-switcher";
import { TheoryPractice } from "@/components/theory/theory-practice";
import type { Locale } from "@/i18n/config";
import { theoryIsPublic } from "@/lib/theory/enabled";

export async function generateMetadata(): Promise<Metadata> {
  return { title: (await getTranslations("theory"))("title") };
}

/** For a student on their own phone: theory practice without an account. */
export default async function PracticePage() {
  if (!theoryIsPublic()) notFound();
  const [locale, t] = await Promise.all([getLocale() as Promise<Locale>, getTranslations("theory")]);
  return (
    <main className="mx-auto flex min-h-dvh max-w-md flex-col gap-6 px-4 py-6">
      <div className="flex items-center justify-between gap-3">
        <GalmeeWordmark />
        <LanguageSwitcher />
      </div>
      <div className="grid gap-1">
        <h1 className="text-2xl font-bold">{t("title")}</h1>
        <p className="text-muted-foreground">{t("intro")}</p>
      </div>
      <TheoryPractice lang={locale} />
      <p className="text-sm text-muted-foreground">{t("notExam")}</p>
    </main>
  );
}
