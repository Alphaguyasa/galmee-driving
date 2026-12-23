"use client";

import { useActionState } from "react";
import { useTranslations } from "next-intl";
import { MessageSquareText } from "lucide-react";
import { remindExamAction } from "@/actions/exam-readiness";
import { KeptForm } from "@/components/galmee/kept-form";
import { Button } from "@/components/ui/button";
import { steady } from "@/lib/galmee/steady";

/** Sends one SMS to every student of the exam who still has to bring something. */
export function RemindForm({ exams }: { exams: string[] }) {
  const t = useTranslations("readiness");
  const tErrors = useTranslations("errors");
  const [state, action, pending] = useActionState(steady(remindExamAction), undefined);
  if (state?.sent !== undefined) return <p role="status" className="font-semibold">{t("reminded", { count: state.sent })}</p>;
  if (exams.length === 0) return null;
  return (
    <KeptForm action={action} className="grid gap-2">
      {exams.map((id) => <input key={id} type="hidden" name="exam" value={id} />)}
      <Button type="submit" size="lg" variant="outline" disabled={pending} aria-busy={pending} className="h-auto min-h-12 py-2 whitespace-normal">
        <MessageSquareText aria-hidden className="size-5" />
        {t("remind", { count: exams.length })}
      </Button>
      <p className="text-sm text-muted-foreground">{t("remindHint")}</p>
      {state?.error ? <p role="alert" className="text-sm text-destructive">{tErrors(state.error)}</p> : null}
    </KeptForm>
  );
}
