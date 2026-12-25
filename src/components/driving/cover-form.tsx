"use client";

import Link from "next/link";
import { useState, useTransition } from "react";
import { useTranslations } from "next-intl";
import { coverAction, type CoverAnswer } from "@/actions/lesson-moves";
import { selectClass } from "@/components/driving/fields";
import { Button } from "@/components/ui/button";
import { proposeCover, whoIsFree, type CoverLesson } from "@/lib/cover";
import { announce, isConnectionLoss, isOldPage } from "@/lib/galmee/steady";

type Open = CoverLesson & { student: string; enrollment: string; plate: string | null; time: string };

/** Each lesson with who is free then; a first proposal is filled in, the office has the last word. */
export function CoverForm({ open, day, instructors, back }: { open: Open[]; day: CoverLesson[]; instructors: { id: string; name: string }[]; back: string }) {
  const t = useTranslations("cover");
  const tErrors = useTranslations("errors");
  const ids = instructors.map((i) => i.id);
  const [picks, setPicks] = useState<ReadonlyMap<string, string>>(() => proposeCover(open, day, ids));
  const [answer, setAnswer] = useState<CoverAnswer>({ moved: [], refused: [] });
  const [error, setError] = useState<string | null>(null);
  const [pending, start] = useTransition();
  const names = new Map(instructors.map((i) => [i.id, i.name]));
  const left = open.filter((l) => !answer.moved.includes(l.id));
  const chosen = left.filter((l) => picks.get(l.id));

  function save() {
    setError(null);
    start(async () => {
      try {
        const now = await coverAction(chosen.map((l) => ({ lesson: l.id, instructor: picks.get(l.id)! })));
        setAnswer((before) => ({ moved: [...before.moved, ...now.moved], refused: now.refused }));
      } catch (e) {
        if (isOldPage(e)) return announce("old");
        if (!isConnectionLoss(e)) throw e;
        setError("unsure");
      }
    });
  }

  return (
    <div className="grid gap-4">
      <ul className="divide-y rounded-md border bg-card">
        {open.map((l) => {
          const done = answer.moved.includes(l.id);
          const free = whoIsFree(l, day, ids, picks);
          const refused = answer.refused.find((r) => r.lesson === l.id);
          return (
            <li key={l.id} className="grid gap-2 p-3">
              <p className="flex flex-wrap items-baseline gap-x-3">
                <span className="num font-semibold">{l.time}</span>
                <Link href={`/students/${l.enrollment}`} prefetch={false} className="font-medium break-words underline-offset-4 hover:underline">{l.student}</Link>
                {l.plate ? <span className="num text-sm text-muted-foreground">{l.plate}</span> : null}
              </p>
              {done ? (
                <p className="text-sm font-semibold text-money-in">{t("now", { name: names.get(picks.get(l.id) ?? "") ?? "" })}</p>
              ) : (
                <>
                  <select
                    aria-label={t("who", { time: l.time, student: l.student })}
                    value={picks.get(l.id) ?? ""}
                    onChange={(e) => setPicks((before) => new Map(before).set(l.id, e.target.value))}
                    className={selectClass}
                  >
                    <option value="">{t("leave")}</option>
                    {instructors.filter((i) => free.includes(i.id) || picks.get(l.id) === i.id).map((i) => <option key={i.id} value={i.id}>{i.name}</option>)}
                  </select>
                  {free.length === 0 ? <p className="text-sm text-owed">{t("nobody")}</p> : null}
                  {refused ? <p role="alert" className="text-sm text-destructive">{tErrors(refused.error)}</p> : null}
                  <Link href={`/schedule/move/${l.id}`} prefetch={false} className="inline-flex min-h-11 w-fit items-center text-sm underline underline-offset-4">{t("otherTime")}</Link>
                </>
              )}
            </li>
          );
        })}
      </ul>
      {error ? <p role="alert" className="text-sm text-destructive">{tErrors(error)}</p> : null}
      {answer.moved.length > 0 ? (
        <p role="status" className="text-sm">
          {t("saved", { count: answer.moved.length })}{" "}
          <Link href="/messages" prefetch={false} className="font-semibold underline underline-offset-4">{t("tell")}</Link>
        </p>
      ) : null}
      {left.length > 0 ? (
        <Button type="button" size="lg" disabled={pending || chosen.length === 0} aria-busy={pending} onClick={save}>{t("save", { count: chosen.length })}</Button>
      ) : (
        <Link href={back} className="inline-flex min-h-11 w-fit items-center font-semibold underline underline-offset-4">{t("back")}</Link>
      )}
    </div>
  );
}
