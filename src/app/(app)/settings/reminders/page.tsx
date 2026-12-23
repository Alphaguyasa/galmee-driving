import Link from "next/link";
import { redirect } from "next/navigation";
import { getTranslations } from "next-intl/server";
import { ChevronLeft } from "lucide-react";
import { saveRemindersAction } from "@/actions/reminders";
import { ActionForm } from "@/components/driving/action-form";
import { QueueReminders } from "@/components/driving/queue-reminders";
import { getReminderSettings, REMINDER_KINDS } from "@/server/dal/reminders";
import { getSession } from "@/server/dal/session";

/** Which SMS students get by themselves in the evening. Owner and manager. */
export default async function RemindersPage() {
  const { profile } = await getSession();
  if (profile.role === "staff") redirect("/");
  const [settings, t, ts, tMsg] = await Promise.all([getReminderSettings(), getTranslations("reminders"), getTranslations("settings"), getTranslations("phoneReminders")]);
  const anyOn = REMINDER_KINDS.some((k) => settings[k]);

  return (
    <div className="grid max-w-xl grid-cols-1 gap-5">
      <div className="grid gap-1">
        <Link href="/settings" className="inline-flex min-h-11 w-fit items-center gap-1 text-sm font-medium text-primary">
          <ChevronLeft className="size-4" aria-hidden />
          {ts("title")}
        </Link>
        <h1 className="text-[1.5625rem] leading-tight font-bold">{t("title")}</h1>
        <p className="text-muted-foreground">{t("intro")}</p>
      </div>
      <ActionForm key={JSON.stringify(settings)} action={saveRemindersAction} submitLabel={t("save")} doneLabel={t("saved")} className="grid gap-4 rounded-md border bg-card p-4">
        {REMINDER_KINDS.map((k) => (
          <label key={k} className="flex min-h-12 cursor-pointer items-start gap-3">
            <input type="checkbox" name={k} defaultChecked={settings[k]} className="mt-0.5 size-6 shrink-0 accent-primary" />
            <span className="grid gap-0.5">
              <span className="font-semibold">{t(`kinds.${k}`)}</span>
              <span className="text-sm text-muted-foreground">{t(`hints.${k}`)}</span>
            </span>
          </label>
        ))}
      </ActionForm>
      {anyOn ? <QueueReminders /> : null}
      <Link href="/messages" className="inline-flex min-h-11 w-fit items-center font-semibold text-primary underline underline-offset-4">{tMsg("fromPhone")}</Link>
      <p className="text-sm text-muted-foreground">{t("note")}</p>
    </div>
  );
}
