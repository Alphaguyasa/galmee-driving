import Link from "next/link";
import { getLocale, getTranslations } from "next-intl/server";
import { ChevronLeft } from "lucide-react";
import { PrintButton } from "@/components/driving/print-button";
import { CashDaySheet } from "@/components/galmee/cash-day-sheet";
import type { Locale } from "@/i18n/config";
import { addDays, addisDay } from "@/lib/addis-time";
import { formatEthiopianDate } from "@/lib/ethiopian-date";
import { cashDayStrings } from "@/lib/galmee/cash-day";
import { formatBirr } from "@/lib/money";
import { listCashMoves } from "@/server/dal/cash-moves";
import { getCashDay } from "@/server/dal/cash-day";
import { getSession } from "@/server/dal/session";
import { day as daySchema } from "@/server/validation";

/** The day's money for closing the drawer: owner and manager see everyone, staff only their own. */
export default async function CashDayPage({ searchParams }: { searchParams: Promise<{ day?: string }> }) {
  const today = addisDay();
  const parsed = daySchema.safeParse((await searchParams).day);
  const day = parsed.success && !Number.isNaN(Date.parse(parsed.data)) && parsed.data <= today ? parsed.data : today;
  const [{ cash, names, mine }, moves, { tenant }, tMethods, tNav, locale] = await Promise.all([
    getCashDay(day),
    listCashMoves(day, day),
    getSession(),
    getTranslations("methods"),
    getTranslations("nav"),
    getLocale() as Promise<Locale>,
  ]);
  const href = (d: string) => (d === today ? "/reports/cash" : `/reports/cash?day=${d}`);

  return (
    <div className="grid max-w-xl grid-cols-1 gap-3">
      <Link href={mine ? "/" : "/reports"} className="inline-flex min-h-11 w-fit items-center gap-1 text-sm font-medium text-primary print:hidden">
        <ChevronLeft className="size-4" aria-hidden />
        {tNav(mine ? "home" : "reports")}
      </Link>
      <CashDaySheet
        lang={locale}
        cash={cash}
        day={day}
        business={tenant.name}
        dayLabel={formatEthiopianDate(day, locale)}
        previousHref={href(addDays(day, -1))}
        nextHref={day === today ? null : href(addDays(day, 1))}
        mine={mine}
        names={names}
        moves={moves}
        movesHref="/money-out"
        methodName={(key) => (tMethods.has(key) ? tMethods(key) : null)}
        birr={(n) => formatBirr(n, locale)}
        printButton={<PrintButton label={cashDayStrings(locale).print} />}
      />
    </div>
  );
}
