import Link from "next/link";
import { ArrowLeft } from "lucide-react";
import { getLocale, getTranslations } from "next-intl/server";
import { ProformaMaker } from "@/components/galmee/proforma-maker";
import type { Locale } from "@/i18n/config";
import { addisDay } from "@/lib/addis-time";
import { isoToEth } from "@/lib/galmee/eth-calendar";
import { newProforma, proformaNumber, proformaStrings } from "@/lib/galmee/proforma";
import { listCourses } from "@/server/dal/driving";
import { getSession } from "@/server/dal/session";

/** A price offer for a company or an office that sends its people to learn, from the school's own courses. */
export default async function ProformaPage() {
  const [{ tenant, userId }, courses, t, locale] = await Promise.all([getSession(), listCourses(), getTranslations("newStudent"), getLocale() as Promise<Locale>]);
  const today = addisDay();
  const s = proformaStrings(locale);
  return (
    <div className="grid max-w-2xl grid-cols-1 gap-5 print:max-w-none">
      <div className="grid gap-1 print:hidden">
        <Link href="/students/new" className="inline-flex min-h-11 w-fit items-center gap-2 text-sm text-primary">
          <ArrowLeft className="size-4" aria-hidden />
          {t("title")}
        </Link>
        <h1 className="text-[1.5625rem] leading-tight font-bold">{s.title}</h1>
        <p className="text-muted-foreground">{s.intro}</p>
      </div>
      <ProformaMaker
        lang={locale}
        scope={`driving:${tenant.id}:${userId}`}
        today={today}
        business={{ name: tenant.name, logoUrl: tenant.logoUrl }}
        start={newProforma({ number: proformaNumber(isoToEth(today), 1), lang: locale })}
        prices={courses.filter((c) => c.active && c.fee > 0).map((c) => ({ name: t("proformaLine", { course: c.name, lessons: c.lessons_total }), price: Number(c.fee) }))}
      />
    </div>
  );
}
