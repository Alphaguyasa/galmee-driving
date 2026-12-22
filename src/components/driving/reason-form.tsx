"use client";

import { useState } from "react";
import { useTranslations } from "next-intl";
import type { ActionState } from "@/actions/driving";
import { ActionForm } from "@/components/driving/action-form";
import { Input } from "@/components/ui/input";

/** A form that needs a reason: ready reasons to tap, or one's own words. The chosen words are sent as `reason`. */
export function ReasonForm({
  action,
  reasons,
  submitLabel,
  children,
}: {
  action: (prev: ActionState, formData: FormData) => Promise<ActionState>;
  /** Ready reasons in the reader's language; "other" (typed) is added at the end. */
  reasons: string[];
  submitLabel: string;
  children?: React.ReactNode;
}) {
  const t = useTranslations("corrections");
  const [chosen, setChosen] = useState<number | null>(null);
  const [other, setOther] = useState("");
  const typed = chosen === reasons.length;
  const reason = chosen === null ? "" : typed ? other.trim() : reasons[chosen];
  return (
    <ActionForm action={action} submitLabel={submitLabel} variant="destructive" className="grid gap-3">
      <input type="hidden" name="reason" value={reason} />
      {children}
      <fieldset className="grid gap-2">
        <legend className="mb-2 text-sm font-medium">{t("why")}</legend>
        {[...reasons, t("other")].map((label, i) => (
          <label key={label} className="flex min-h-12 cursor-pointer items-center gap-3 rounded-md border bg-card px-3 py-2 has-[:checked]:border-primary has-[:checked]:bg-accent">
            <input type="radio" name="choice" checked={chosen === i} onChange={() => setChosen(i)} className="size-5 shrink-0 accent-[var(--asphalt)]" />
            {label}
          </label>
        ))}
        {typed ? <Input aria-label={t("write")} placeholder={t("write")} value={other} onChange={(e) => setOther(e.target.value)} maxLength={200} /> : null}
      </fieldset>
    </ActionForm>
  );
}
