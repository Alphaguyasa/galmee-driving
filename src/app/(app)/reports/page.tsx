import Link from "next/link";
import { redirect } from "next/navigation";
import { Download, Wallet } from "lucide-react";
import { getLocale, getTranslations } from "next-intl/server";
import { ReportsView } from "@/components/reports-view";
import { buttonVariants } from "@/components/ui/button";
import { addisDay } from "@/lib/addis-time";
import { cashDayStrings } from "@/lib/galmee/cash-day";
import { cn } from "@/lib/utils";
import { canCorrect } from "@/server/dal/corrections";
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
  const [t, locale, { profile, tenant }] = await Promise.all([getTranslations("reports"), getLocale(), getSession()]);
  if (profile.role === "staff") redirect("/");
  return (
    <div className="grid max-w-5xl grid-cols-[minmax(0,1fr)] gap-4">
      <div className="grid gap-1">
        <h1 className="text-[1.5625rem] leading-tight font-bold">{t("title")}</h1>
        <p className="text-muted-foreground print:hidden">{t("intro")}</p>
      </div>
      <Link href="/reports/cash" prefetch={false} className={cn(buttonVariants({ variant: "outline" }), "w-fit print:hidden")}>
        <Wallet aria-hidden />
        {cashDayStrings(locale).link}
      </Link>
      <ReportsView lang={locale} today={addisDay()} tenantName={tenant.name} hasCancellations={await canCorrect()} />
      {profile.role === "owner" ? <ExportAll /> : null}
    </div>
  );
}
