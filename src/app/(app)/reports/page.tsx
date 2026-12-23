import Link from "next/link";
import { redirect } from "next/navigation";
import { Download, HandCoins, Wallet } from "lucide-react";
import { getLocale, getTranslations } from "next-intl/server";
import { ReportsView } from "@/components/reports-view";
import { buttonVariants } from "@/components/ui/button";
import { addisDay } from "@/lib/addis-time";
import { cashDayStrings } from "@/lib/galmee/cash-day";
import { cn } from "@/lib/utils";
import { getSession } from "@/server/dal/session";

/** The owner's one-file copy of every record (served by /reports/export-all). */
async function ExportAll() {
  const t = await getTranslations("export");
  return (
    <section aria-labelledby="export-all" className="grid gap-2 border-t pt-5 md:max-w-md print:hidden">
      <h2 id="export-all" className="text-lg font-bold">
        {t("title")}
      </h2>
      <p className="text-muted-foreground">{t("hint")}</p>
      <a href="/reports/export-all" download className={cn(buttonVariants({ variant: "outline", size: "lg" }), "h-auto min-h-12 justify-self-start py-2 whitespace-normal")}>
        <Download aria-hidden className="size-4" />
        {t("button")}
      </a>
    </section>
  );
}

/** Money reports are for owners and managers, like Setup. */
export default async function ReportsPage() {
  const [t, tPay, locale, { profile, tenant }] = await Promise.all([getTranslations("reports"), getTranslations("instructorPay"), getLocale(), getSession()]);
  if (profile.role === "staff") redirect("/");
  return (
    <div className="grid max-w-5xl grid-cols-[minmax(0,1fr)] gap-4">
      <div className="grid gap-1">
        <h1 className="text-[1.5625rem] leading-tight font-bold">{t("title")}</h1>
        <p className="text-muted-foreground print:hidden">{t("intro")}</p>
      </div>
      <div className="flex flex-wrap gap-2 print:hidden">
        <Link href="/reports/cash" prefetch={false} className={cn(buttonVariants({ variant: "outline" }), "h-auto min-h-11 whitespace-normal")}>
          <Wallet aria-hidden />
          {cashDayStrings(locale).link}
        </Link>
        <Link href="/reports/pay" prefetch={false} className={cn(buttonVariants({ variant: "outline" }), "h-auto min-h-11 whitespace-normal")}>
          <HandCoins aria-hidden />
          {tPay("title")}
        </Link>
      </div>
      <ReportsView lang={locale} today={addisDay()} tenantName={tenant.name} />
      {profile.role === "owner" ? <ExportAll /> : null}
    </div>
  );
}
