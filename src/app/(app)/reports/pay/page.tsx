import Link from "next/link";
import { redirect } from "next/navigation";
import { getLocale, getTranslations } from "next-intl/server";
import { ArrowLeft, ChevronLeft, ChevronRight, Users } from "lucide-react";
import { InstructorPay } from "@/components/driving/instructor-pay";
import { EmptyState } from "@/components/galmee/empty-state";
import { buttonVariants } from "@/components/ui/button";
import type { Locale } from "@/i18n/config";
import { addisDay } from "@/lib/addis-time";
import { formatEthMonth, monthPeriod } from "@/lib/galmee/eth-calendar";
import { teachingOf } from "@/lib/instructor-pay";
import { cn } from "@/lib/utils";
import { listInstructors, listTaughtLessons } from "@/server/dal/driving";
import { getSession } from "@/server/dal/session";

const MONTHS_BACK = 13;

/** What each instructor taught in an Ethiopian month, and the pay for it with the school's own rate. */
export default async function InstructorPayPage({ searchParams }: { searchParams: Promise<{ back?: string }> }) {
  const { profile, tenant, userId } = await getSession();
  if (profile.role === "staff") redirect("/");
  const asked = Number((await searchParams).back ?? 0);
  const back = Number.isInteger(asked) && asked > 0 ? Math.min(asked, MONTHS_BACK) : 0;
  const month = monthPeriod(addisDay(), -back);
  const [t, tr, locale, lessons, people] = await Promise.all([getTranslations("instructorPay"), getTranslations("reports"), getLocale() as Promise<Locale>, listTaughtLessons(month.from, month.to), listInstructors()]);
  const rows = teachingOf(lessons, people);
  const label = formatEthMonth(month.ethYear, month.ethMonth, locale);
  const step = cn(buttonVariants({ variant: "ghost", size: "icon" }), "size-12");
  const href = (n: number) => `/reports/pay${n ? `?back=${n}` : ""}`;

  return (
    <div className="grid max-w-xl grid-cols-1 gap-5 print:max-w-none">
      <div className="grid gap-2 print:hidden">
        <Link href="/reports" className="inline-flex min-h-11 items-center gap-2 justify-self-start text-sm text-primary">
          <ArrowLeft className="size-4" aria-hidden />
          {tr("title")}
        </Link>
        <h1 className="text-[1.5625rem] leading-tight font-bold">{t("title")}</h1>
        <p className="text-muted-foreground">{t("intro")}</p>
        <nav aria-label={t("month")} className="flex items-center justify-between gap-2 rounded-md border bg-card p-1">
          {back < MONTHS_BACK ? (
            <Link href={href(back + 1)} prefetch={false} className={step} aria-label={t("earlier")}>
              <ChevronLeft aria-hidden />
            </Link>
          ) : (
            <span className="size-12" aria-hidden />
          )}
          <p className="num text-center font-semibold">{label}</p>
          {back > 0 ? (
            <Link href={href(back - 1)} prefetch={false} className={step} aria-label={t("later")}>
              <ChevronRight aria-hidden />
            </Link>
          ) : (
            <span className="size-12" aria-hidden />
          )}
        </nav>
      </div>
      {rows.length === 0 ? <EmptyState icon={Users} message={t("empty")} /> : <InstructorPay key={label} rows={rows} scope={`driving:${tenant.id}:${userId}`} business={tenant.name} month={label} />}
    </div>
  );
}
