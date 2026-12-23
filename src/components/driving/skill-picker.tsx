"use client";

import { useEffect, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { useTranslations } from "next-intl";
import { Check } from "lucide-react";
import { Button } from "@/components/ui/button";
import { drivingErrorKey } from "@/lib/driving-errors";
import { QueueClosedError } from "@/lib/galmee/offline-sync";
import { useSyncState } from "@/lib/galmee/use-sync-state";
import { getOffline } from "@/lib/offline";
import { waitingSkills } from "@/lib/offline-pay";
import { SKILLS, type Skill } from "@/server/validation";

/**
 * Skill taps for an attended lesson, saved together. Without a network they wait on this phone, behind the mark
 * "attended" of the same lesson when that is still waiting too.
 */
export function SkillPicker({ lesson, student, skills }: { lesson: string; student: string; skills: readonly Skill[] }) {
  const t = useTranslations("skills");
  const tErr = useTranslations("errors");
  const router = useRouter();
  const [{ queue, engine }] = useState(getOffline);
  const syncState = useSyncState(engine);
  const [waiting, setWaiting] = useState<Skill[] | null>(null);
  /** Null until something is tapped: then the server's list, or what waits on the phone, is shown. */
  const [picked, setPicked] = useState<readonly Skill[] | null>(null);
  const [saved, setSaved] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [pending, start] = useTransition();

  useEffect(() => {
    let live = true;
    queue
      .list("pending")
      .then((entries) => live && setWaiting(waitingSkills(entries, lesson)))
      .catch(() => {}); // no storage on this browser: nothing can be waiting
    return () => {
      live = false;
    };
  }, [queue, syncState, lesson]);

  const known = waiting ?? skills;
  const ticked = new Set(picked ?? known);

  const save = () =>
    start(async () => {
      setError(null);
      const chosen = SKILLS.filter((s) => ticked.has(s));
      try {
        const res = await engine.callOrQueue("dr_set_lesson_skills", { p_lesson: lesson, p_skills: chosen, p_label: student });
        if (res.status === "rejected") return setError(tErr(drivingErrorKey(res.error.message)));
        if (res.status === "ok") {
          setSaved(true);
          router.refresh();
        } else {
          setWaiting(chosen);
          setPicked(null);
        }
      } catch (e) {
        setError(tErr(e instanceof QueueClosedError ? "locked" : "generic"));
      }
    });

  return (
    <details className="group rounded-md border bg-card">
      <summary className="flex min-h-11 cursor-pointer list-none items-center justify-between gap-2 px-3 text-sm [&::-webkit-details-marker]:hidden">
        <span className="shrink-0 font-medium">{t("title")}</span>
        <span className="min-w-0 truncate text-muted-foreground">
          {known.length === 0 ? t("none") : SKILLS.filter((s) => known.includes(s)).map((s) => t(`name.${s}`)).join(" · ")}
        </span>
      </summary>
      <div className="grid gap-3 border-t p-3">
        <fieldset className="flex flex-wrap gap-2">
          <legend className="sr-only">{t("title")}</legend>
          {SKILLS.map((s) => (
            <label
              key={s}
              className="inline-flex min-h-11 cursor-pointer items-center gap-1.5 rounded-full border px-3 text-sm has-checked:border-foreground has-checked:bg-foreground has-checked:text-background has-focus-visible:ring-2 has-focus-visible:ring-ring"
            >
              <input
                type="checkbox"
                checked={ticked.has(s)}
                onChange={(e) => {
                  setSaved(false);
                  setPicked(e.target.checked ? [...ticked, s] : [...ticked].filter((x) => x !== s));
                }}
                className="peer sr-only"
              />
              <Check aria-hidden className="hidden size-4 peer-checked:block" />
              {t(`name.${s}`)}
            </label>
          ))}
        </fieldset>
        {error ? <p role="alert" className="text-sm text-destructive">{error}</p> : null}
        <Button type="button" size="sm" variant="secondary" className="h-11 justify-self-start" disabled={pending} aria-busy={pending} onClick={save}>{t("save")}</Button>
        {waiting ? <p role="status" className="text-sm font-medium">{t("waiting")}</p> : saved ? <p role="status" className="text-sm text-muted-foreground">{t("saved")}</p> : null}
      </div>
    </details>
  );
}
