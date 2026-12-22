import Link from "next/link";
import { redirect } from "next/navigation";
import { getLocale, getTranslations } from "next-intl/server";
import { ChevronLeft } from "lucide-react";
import { moveRequirementAction, saveRequirementAction, toggleRequirementAction } from "@/actions/exam-readiness";
import { ActionForm } from "@/components/driving/action-form";
import { selectClass } from "@/components/driving/fields";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import type { Requirement } from "@/lib/exam-readiness";
import { requirementName } from "@/lib/galmee/exam-pack";
import { listRequirements } from "@/server/dal/exam-readiness";
import { getSession } from "@/server/dal/session";
import { REQUIREMENT_CHECKS, type RequirementCheck } from "@/server/validation";

const checkOf = (r: Requirement): RequirementCheck => r.documentKind ?? r.computedRule ?? "manual";

/** What the transport office asks for before an exam. Owner and manager only. */
export default async function ExamListPage() {
  const { profile } = await getSession();
  if (profile.role === "staff") redirect("/");
  const [t, tDocs, locale, list] = await Promise.all([getTranslations("examList"), getTranslations("documents"), getLocale(), listRequirements()]);
  const checkText = (c: RequirementCheck) => (c === "manual" || c === "balance_zero" || c === "age_18" ? t(`checks.${c}`) : t("checks.paper", { paper: tDocs(c) }));

  const fields = (prefix: string, r?: Requirement) => (
    <>
      {r ? <input type="hidden" name="id" value={r.id} /> : null}
      {r ? <input type="hidden" name="sort" value={r.sort} /> : null}
      <div className="grid gap-2"><Label htmlFor={`${prefix}-am`}>{t("nameAm")}</Label><Input id={`${prefix}-am`} name="nameAm" lang="am" maxLength={80} defaultValue={r?.nameAm ?? ""} autoComplete="off" /></div>
      <div className="grid gap-2"><Label htmlFor={`${prefix}-om`}>{t("nameOm")}</Label><Input id={`${prefix}-om`} name="nameOm" lang="om" maxLength={80} defaultValue={r?.nameOm ?? ""} autoComplete="off" /></div>
      <div className="grid gap-2"><Label htmlFor={`${prefix}-en`}>{t("name")}</Label><Input id={`${prefix}-en`} name="name" required minLength={2} maxLength={80} defaultValue={r?.name} autoComplete="off" /></div>
      <div className="grid gap-2">
        <Label htmlFor={`${prefix}-check`}>{t("check")}</Label>
        <select id={`${prefix}-check`} name="check" defaultValue={r ? checkOf(r) : "manual"} className={selectClass}>
          {REQUIREMENT_CHECKS.map((c) => <option key={c} value={c}>{checkText(c)}</option>)}
        </select>
      </div>
    </>
  );

  return (
    <div className="grid max-w-2xl gap-5">
      <div className="grid gap-1">
        <Link href="/settings" className="inline-flex min-h-11 items-center gap-1 text-sm text-muted-foreground"><ChevronLeft className="size-4" aria-hidden />{t("back")}</Link>
        <h1 className="text-[1.5625rem] leading-tight font-bold">{t("title")}</h1>
        <p className="text-sm text-muted-foreground">{t("hint")}</p>
      </div>

      <ol className="grid gap-2">
        {list.map((r, i) => {
          const name = requirementName(r, locale);
          return (
            <li key={r.id} className={r.active ? "grid gap-2 rounded-md border bg-card p-3" : "grid gap-2 rounded-md border bg-muted/50 p-3"}>
              <div>
                <p className="font-semibold break-words">{name}{r.active ? "" : ` (${t("off")})`}</p>
                <p className="text-sm text-muted-foreground">{checkText(checkOf(r))}</p>
              </div>
              <div className="flex flex-wrap gap-2">
                {i > 0 ? (
                  <ActionForm action={moveRequirementAction} submitLabel={t("up")} size="sm" variant="outline" className="contents">
                    <input type="hidden" name="id" value={r.id} /><input type="hidden" name="step" value="up" />
                  </ActionForm>
                ) : null}
                {i < list.length - 1 ? (
                  <ActionForm action={moveRequirementAction} submitLabel={t("down")} size="sm" variant="outline" className="contents">
                    <input type="hidden" name="id" value={r.id} /><input type="hidden" name="step" value="down" />
                  </ActionForm>
                ) : null}
                <ActionForm action={toggleRequirementAction} submitLabel={t(r.active ? "turnOff" : "turnOn")} size="sm" variant="outline" className="contents">
                  <input type="hidden" name="id" value={r.id} /><input type="hidden" name="active" value={r.active ? "false" : "true"} />
                </ActionForm>
              </div>
              <details>
                <summary className="inline-flex min-h-11 cursor-pointer items-center text-sm font-semibold underline underline-offset-4">{t("edit", { name })}</summary>
                <ActionForm action={saveRequirementAction} submitLabel={t("save")} doneLabel={t("saved")} className="mt-2 grid gap-3">{fields(r.id, r)}</ActionForm>
              </details>
            </li>
          );
        })}
      </ol>

      <section className="grid gap-3 rounded-md border bg-card p-3">
        <h2 className="text-lg font-semibold">{t("add")}</h2>
        <ActionForm clearOnDone action={saveRequirementAction} submitLabel={t("addAction")} doneLabel={t("saved")} className="grid gap-3">{fields("new")}</ActionForm>
      </section>
    </div>
  );
}
