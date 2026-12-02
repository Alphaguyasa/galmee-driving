import { redirect } from "next/navigation";
import { getLocale, getTranslations } from "next-intl/server";
import { ReportsView } from "@/components/reports-view";
import { addisDay } from "@/lib/addis-time";
import { getSession } from "@/server/dal/session";

/** Money reports are for owners and managers, like Setup. */
export default async function ReportsPage() {
  const [t, locale, { profile, tenant }] = await Promise.all([getTranslations("reports"), getLocale(), getSession()]);
  if (profile.role === "staff") redirect("/");
  return (
    <div className="grid max-w-5xl gap-4">
      <div className="grid gap-1">
        <h1 className="text-[1.5625rem] leading-tight font-bold">{t("title")}</h1>
        <p className="text-muted-foreground print:hidden">{t("intro")}</p>
      </div>
      <ReportsView lang={locale} today={addisDay()} tenantName={tenant.name} />
    </div>
  );
}
