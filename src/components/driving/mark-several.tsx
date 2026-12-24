"use client";

import { useEffect, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { useTranslations } from "next-intl";
import { Button } from "@/components/ui/button";
import { drivingErrorKey } from "@/lib/driving-errors";
import { QueueClosedError } from "@/lib/galmee/offline-sync";
import { useSyncState } from "@/lib/galmee/use-sync-state";
import { getOffline } from "@/lib/offline";
import { waitingMark } from "@/lib/offline-pay";

type One = { id: string; student: string; when: string };

/** At the end of the day: everybody who came in one tap. Whoever did not is unticked first and marked alone. Also without a network. */
export function MarkSeveral({ lessons }: { lessons: One[] }) {
  const t = useTranslations("lessons");
  const tErr = useTranslations("errors");
  const router = useRouter();
  const [{ queue, engine }] = useState(getOffline);
  const syncState = useSyncState(engine);
  const [off, setOff] = useState<ReadonlySet<string>>(new Set());
  const [waiting, setWaiting] = useState<ReadonlySet<string>>(new Set());
  const [refused, setRefused] = useState<{ id: string; line: string }[]>([]);
  const [pending, start] = useTransition();

  useEffect(() => {
    let live = true;
    queue
      .list("pending")
      .then((entries) => live && setWaiting(new Set(lessons.filter((l) => waitingMark(entries, l.id)).map((l) => l.id))))
      .catch(() => {}); // no storage on this browser: nothing can be waiting
    return () => {
      live = false;
    };
  }, [queue, syncState, lessons]);

  const open = lessons.filter((l) => !waiting.has(l.id));
  const chosen = open.filter((l) => !off.has(l.id));
  if (open.length < 2) return null;

  const save = () =>
    start(async () => {
      const no: { id: string; line: string }[] = [];
      const kept = new Set(waiting);
      for (const l of chosen) {
        try {
          const res = await engine.callOrQueue("dr_mark_lesson", { p_lesson: l.id, p_status: "attended", p_label: l.student });
          if (res.status === "rejected") no.push({ id: l.id, line: `${l.when} ${l.student}: ${tErr(drivingErrorKey(res.error.message))}` });
          else if (res.status !== "ok") kept.add(l.id);
        } catch (e) {
          no.push({ id: l.id, line: tErr(e instanceof QueueClosedError ? "locked" : "generic") });
          break; // the rest would be refused for the same reason
        }
      }
      setWaiting(kept);
      setRefused(no);
      router.refresh();
    });

  return (
    <details className="my-2 rounded-md border bg-card p-3 print:hidden">
      <summary className="cursor-pointer font-semibold">{t("several", { count: open.length })}</summary>
      <p className="mt-2 text-sm text-muted-foreground">{t("severalHint")}</p>
      <ul className="my-2 divide-y">
        {open.map((l) => (
          <li key={l.id}>
            <label className="flex min-h-12 items-center gap-3">
              <input
                type="checkbox"
                className="size-5 shrink-0 accent-primary"
                checked={!off.has(l.id)}
                onChange={(e) => {
                  const next = new Set(off);
                  if (e.target.checked) next.delete(l.id);
                  else next.add(l.id);
                  setOff(next);
                }}
              />
              <span className="num shrink-0 text-sm">{l.when}</span>
              <span className="min-w-0 break-words">{l.student}</span>
            </label>
          </li>
        ))}
      </ul>
      {refused.length > 0 ? (
        <ul role="alert" className="mb-3 grid gap-1 text-sm text-destructive">
          {refused.map((r) => <li key={r.id}>{r.line}</li>)}
        </ul>
      ) : null}
      <Button type="button" size="lg" className="w-full" disabled={pending || chosen.length === 0} aria-busy={pending} onClick={save}>
        {t("severalSave", { count: chosen.length })}
      </Button>
    </details>
  );
}
