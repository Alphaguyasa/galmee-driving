"use client";

import { useActionState } from "react";
import { useTranslations } from "next-intl";
import { MessageSquareText } from "lucide-react";
import { queueRemindersAction } from "@/actions/reminders";
import { Button } from "@/components/ui/button";
import { steady } from "@/lib/galmee/steady";

/** Prepares today's reminders now instead of waiting for the evening. */
export function QueueReminders() {
  const t = useTranslations("reminders");
  const tErrors = useTranslations("errors");
  const [state, action, pending] = useActionState(steady(queueRemindersAction), undefined);
  return (
    <form action={action} className="grid justify-items-start gap-2">
      <Button type="submit" variant="outline" size="lg" disabled={pending} aria-busy={pending} className="h-auto min-h-12 py-2 whitespace-normal">
        <MessageSquareText aria-hidden className="size-5 shrink-0" />
        {t("now")}
      </Button>
      {state?.sent !== undefined ? <p role="status" className="font-semibold">{t("queued", { count: state.sent })}</p> : null}
      {state?.error ? <p role="alert" className="text-sm text-destructive">{tErrors(state.error)}</p> : null}
    </form>
  );
}
