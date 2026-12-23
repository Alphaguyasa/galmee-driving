import { getTranslations } from "next-intl/server";
import { Check } from "lucide-react";
import { SKILLS, type Skill } from "@/server/validation";

/** The student's skill progress: every skill, marked once shown in any attended lesson. */
export async function SkillProgress({ gained }: { gained: Skill[] }) {
  const t = await getTranslations("skills");
  const have = new Set(gained);
  return (
    <div className="grid gap-2">
      <p className="text-sm text-muted-foreground">{t("progress", { done: have.size, total: SKILLS.length })}</p>
      <ul className="flex flex-wrap gap-2">
        {SKILLS.map((s) => (
          <li
            key={s}
            className={
              have.has(s)
                ? "inline-flex min-h-9 items-center gap-1.5 rounded-full border border-foreground bg-foreground px-3 text-sm text-background"
                : "inline-flex min-h-9 items-center rounded-full border border-dashed px-3 text-sm text-muted-foreground"
            }
          >
            {have.has(s) ? <Check aria-hidden className="size-4" /> : null}
            {t(`name.${s}`)}
            <span className="sr-only">{have.has(s) ? t("shown") : t("notYet")}</span>
          </li>
        ))}
      </ul>
    </div>
  );
}
