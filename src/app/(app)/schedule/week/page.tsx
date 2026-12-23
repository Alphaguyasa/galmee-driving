import Link from "next/link";
import { getLocale, getTranslations } from "next-intl/server";
import { ChevronLeft, ChevronRight } from "lucide-react";
import { PrintButton } from "@/components/driving/print-button";
import { buttonVariants } from "@/components/ui/button";
import type { Locale } from "@/i18n/config";
import { addDays, addisDay } from "@/lib/addis-time";
import { formatEthiopianDate, parseGregorian, toEthiopian } from "@/lib/ethiopian-date";
import { cn } from "@/lib/utils";
import { weekPlan, weekStart } from "@/lib/week-plan";
import { listInstructors, listWeekLessons } from "@/server/dal/driving";
import { day as dayParam } from "@/server/validation";

const weekdayTag = (locale: Locale) => (locale === "om" ? "om-ET" : locale === "am" ? "am-ET" : "en-GB");

/** The week of every instructor: how many lessons on each day, so the desk sees at a glance who still has room. */
export default async function WeekPage({ searchParams }: { searchParams: Promise<{ day?: string }> }) {
  const sp = await searchParams;
  const today = addisDay();
  const monday = weekStart(dayParam.safeParse(sp.day).success ? sp.day! : today);
  const [t, locale, lessons, instructors] = await Promise.all([getTranslations("schedule"), getLocale() as Promise<Locale>, listWeekLessons(monday), listInstructors()]);
  const plan = weekPlan(monday, lessons, instructors);
  const date = (d: string) => formatEthiopianDate(d, locale, { withEra: false });
  const weekday = new Intl.DateTimeFormat(weekdayTag(locale), { weekday: "short", timeZone: "UTC" });

  return (
    <div className="grid max-w-4xl gap-4 *:min-w-0">
      <div className="grid gap-1">
        <Link href="/schedule" className="inline-flex min-h-11 w-fit items-center text-sm font-semibold underline underline-offset-4 print:hidden">{t("backToDay")}</Link>
        <h1 className="text-[1.5625rem] leading-tight font-bold">{t("weekTitle")}</h1>
      </div>
      <div className="flex items-center justify-between gap-2">
        <Link href={`/schedule/week?day=${addDays(monday, -7)}`} aria-label={t("previousWeek")} className={cn(buttonVariants({ variant: "outline", size: "icon" }), "print:hidden")}>
          <ChevronLeft aria-hidden />
        </Link>
        <p className="num text-center font-semibold">{date(monday)} – {date(addDays(monday, 6))}</p>
        <Link href={`/schedule/week?day=${addDays(monday, 7)}`} aria-label={t("nextWeek")} className={cn(buttonVariants({ variant: "outline", size: "icon" }), "print:hidden")}>
          <ChevronRight aria-hidden />
        </Link>
      </div>

      {plan.rows.length === 0 ? <p className="text-muted-foreground">{t("noInstructors")}</p> : (
        <div className="relative overflow-x-auto rounded-md border bg-card print:overflow-visible" role="region" aria-label={t("weekTitle")} tabIndex={0}>
          <table className="w-full border-collapse text-sm">
            <thead>
              <tr className="border-b">
                <th scope="col" className="sticky left-0 z-10 min-w-28 border-r bg-card px-2 py-2 text-left font-semibold">{t("instructor")}</th>
                {plan.days.map((d) => (
                  <th key={d} scope="col" aria-current={d === today ? "date" : undefined} className={cn("num min-w-12 px-1 py-2 text-center font-normal", d === today && "bg-secondary font-bold")}>
                    <span className="block text-xs">{weekday.format(new Date(`${d}T00:00:00Z`))}</span>
                    {toEthiopian(parseGregorian(d)).day}
                    <span className="sr-only"> {date(d)}</span>
                  </th>
                ))}
                <th scope="col" className="px-2 py-2 text-center font-semibold">{t("weekTotal")}</th>
              </tr>
            </thead>
            <tbody className="divide-y">
              {plan.rows.map((r) => (
                <tr key={r.id}>
                  <th scope="row" className="sticky left-0 z-10 max-w-36 border-r bg-card px-2 py-2 text-left font-semibold break-words">{r.name}</th>
                  {r.days.map((c, i) => (
                    <td key={plan.days[i]} className={cn("p-0 text-center", plan.days[i] === today && "bg-secondary")}>
                      <Link
                        href={`/schedule?day=${plan.days[i]}&instructor=${r.id}`}
                        prefetch={false}
                        aria-label={t("cell", { name: r.name, date: date(plan.days[i]), count: c.total })}
                        className={cn("num flex min-h-12 items-center justify-center text-base focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-ring", c.total > 0 ? "font-bold" : "text-muted-foreground")}
                      >
                        {c.total > 0 ? c.total : "–"}
                      </Link>
                    </td>
                  ))}
                  <td className="num px-2 text-center font-bold">{r.total}</td>
                </tr>
              ))}
            </tbody>
            <tfoot>
              <tr className="border-t-2 font-semibold">
                <th scope="row" className="sticky left-0 z-10 border-r bg-card px-2 py-2 text-left">{t("dayTotal")}</th>
                {plan.perDay.map((n, i) => <td key={plan.days[i]} className={cn("num py-2 text-center", plan.days[i] === today && "bg-secondary")}>{n}</td>)}
                <td className="num px-2 text-center">{plan.perDay.reduce((a, b) => a + b, 0)}</td>
              </tr>
            </tfoot>
          </table>
        </div>
      )}
      <p className="text-sm text-muted-foreground print:hidden">{t("weekHint")}</p>
      <div className="print:hidden"><PrintButton label={t("printWeek")} /></div>
    </div>
  );
}
