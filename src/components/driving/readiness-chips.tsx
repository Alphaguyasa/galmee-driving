"use client";

import { useActionState, useEffect, useState } from "react";
import Link from "next/link";
import { useTranslations } from "next-intl";
import { CheckCircle2, CircleAlert, CircleSlash } from "lucide-react";
import { documentAction, type ActionState } from "@/actions/driving";
import { examCheckAction } from "@/actions/exam-readiness";
import { KeptForm } from "@/components/galmee/kept-form";
import { Sheet } from "@/components/galmee/sheet";
import { Button, buttonVariants } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import type { ReadinessCell, RequirementKind } from "@/lib/exam-readiness";
import { cn } from "@/lib/utils";
import { steady } from "@/lib/galmee/steady";

export type ChipItem = {
  requirement: string;
  name: string;
  kind: RequirementKind;
  documentKind: string | null;
  computedRule: string | null;
  cell: ReadinessCell;
};

const LOOK = {
  ok: { icon: CheckCircle2, className: "border-money-in/40 text-money-in" },
  missing: { icon: CircleAlert, className: "border-urgent/50 bg-urgent/5 font-semibold text-urgent" },
  waived: { icon: CircleSlash, className: "border-border text-foreground" },
} as const;

/** One student's exam list as buttons: icon, word and state. A tap opens what can be done about it. */
export function ReadinessChips({ exam, enrollment, student, items }: { exam: string; enrollment: string; student: string; items: ChipItem[] }) {
  const t = useTranslations("readiness");
  const [open, setOpen] = useState<string | null>(null);
  const item = items.find((i) => i.requirement === open) ?? null;
  return (
    <>
      <ul className="flex flex-wrap gap-2">
        {items.map((i) => {
          const { icon: Icon, className } = LOOK[i.cell.state];
          return (
            <li key={i.requirement} className="min-w-0">
              <button
                type="button"
                onClick={() => setOpen(i.requirement)}
                className={cn("inline-flex min-h-11 max-w-full items-center gap-1.5 rounded-md border bg-card px-3 py-1.5 text-left text-sm", className)}
              >
                <Icon aria-hidden className="size-4 shrink-0" />
                <span className="min-w-0 break-words">{i.name}</span>
                <span className="sr-only">: {t(`state.${i.cell.state}`)}</span>
              </button>
            </li>
          );
        })}
      </ul>
      <Sheet open={item !== null} onClose={() => setOpen(null)} title={item?.name ?? ""} closeLabel={t("close")}>
        {item ? <CheckSheet key={item.requirement} exam={exam} enrollment={enrollment} student={student} item={item} onDone={() => setOpen(null)} /> : null}
      </Sheet>
    </>
  );
}

function SheetForm({ action, onDone, submit, variant, fields, children }: {
  action: (prev: ActionState, data: FormData) => Promise<ActionState>;
  onDone: () => void;
  submit: string;
  variant?: "default" | "outline";
  fields: Record<string, string>;
  children?: React.ReactNode;
}) {
  const tErrors = useTranslations("errors");
  const [state, formAction, pending] = useActionState(steady(action), undefined);
  useEffect(() => {
    if (state?.done) onDone();
  }, [state, onDone]);
  return (
    <KeptForm action={formAction} className="grid gap-2">
      {Object.entries(fields).map(([k, v]) => <input key={k} type="hidden" name={k} value={v} />)}
      {children}
      {state?.error ? <p role="alert" className="text-sm text-destructive">{tErrors(state.error)}</p> : null}
      <Button type="submit" size="lg" variant={variant} disabled={pending} aria-busy={pending}>{submit}</Button>
    </KeptForm>
  );
}

function CheckSheet({ exam, enrollment, student, item, onDone }: { exam: string; enrollment: string; student: string; item: ChipItem; onDone: () => void }) {
  const t = useTranslations("readiness");
  const { cell } = item;
  const base = { exam, requirement: item.requirement };
  const noteId = `note-${exam}-${item.requirement}`;
  const why =
    cell.state !== "missing" ? null
    : item.kind === "document" ? t("whyPaper")
    : item.computedRule === "balance_zero" ? t("whyPaid")
    : item.computedRule === "age_18" ? t(cell.reason === "no_birth_date" ? "whyNoBirth" : "whyAge")
    : t("whyManual");
  return (
    <div className="grid gap-4">
      <div className="grid gap-1">
        <p className="font-semibold">{student}</p>
        <p className="text-sm">{t(`state.${cell.state}`)}{cell.note ? `: ${cell.note}` : ""}</p>
        {why ? <p className="text-sm text-muted-foreground">{why}</p> : null}
      </div>
      {cell.state === "missing" && item.kind === "manual" ? <SheetForm action={examCheckAction} onDone={onDone} submit={t("markOk")} fields={{ ...base, state: "ok" }} /> : null}
      {cell.state === "missing" && item.kind === "document" && item.documentKind ? (
        <SheetForm action={documentAction} onDone={onDone} submit={t("markPaper")} fields={{ enrollment, kind: item.documentKind, received: "true" }} />
      ) : null}
      {item.kind !== "manual" ? (
        <Link href={`/students/${enrollment}`} className={cn(buttonVariants({ variant: "outline", size: "lg" }))}>{t("openStudent")}</Link>
      ) : null}
      {cell.state === "missing" ? (
        <SheetForm action={examCheckAction} onDone={onDone} submit={t("waive")} variant="outline" fields={{ ...base, state: "waived" }}>
          <Label htmlFor={noteId}>{t("waiveNote")}</Label>
          <Input id={noteId} name="note" required minLength={2} maxLength={200} autoComplete="off" />
        </SheetForm>
      ) : null}
      {cell.state === "waived" || (cell.state === "ok" && item.kind === "manual") ? (
        <SheetForm action={examCheckAction} onDone={onDone} submit={t("undo")} variant="outline" fields={{ ...base, state: "missing" }} />
      ) : null}
    </div>
  );
}
