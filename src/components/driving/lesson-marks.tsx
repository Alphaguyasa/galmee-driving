"use client";

import { useEffect, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { useTranslations } from "next-intl";
import { SkillPicker } from "@/components/driving/skill-picker";
import { Button } from "@/components/ui/button";
import { drivingErrorKey } from "@/lib/driving-errors";
import { QueueClosedError } from "@/lib/galmee/offline-sync";
import { useSyncState } from "@/lib/galmee/use-sync-state";
import { getOffline } from "@/lib/offline";
import { waitingMark, type LessonMark } from "@/lib/offline-pay";

/**
 * Attended, missed or cancelled, also in the car park with no network: the mark waits on this phone.
 * Whether the lesson has started is asked of the phone's clock, because the saved page can be hours old.
 */
export function LessonMarks({ lesson, student, startsAt, renderedAt, marked }: { lesson: string; student: string; startsAt: string; renderedAt: number; /** What it says now, when a mark is put right. */ marked?: string }) {
  const t = useTranslations("lessons");
  const tErr = useTranslations("errors");
  const router = useRouter();
  const [{ queue, engine }] = useState(getOffline);
  const syncState = useSyncState(engine);
  const [now, setNow] = useState(renderedAt);
  const [waiting, setWaiting] = useState<LessonMark | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [pending, start] = useTransition();

  useEffect(() => {
    const tick = () => setNow(Date.now());
    const first = setTimeout(tick, 0);
    const every = setInterval(tick, 60_000);
    return () => {
      clearTimeout(first);
      clearInterval(every);
    };
  }, []);

  useEffect(() => {
    let live = true;
    queue
      .list("pending")
      .then((entries) => live && setWaiting(waitingMark(entries, lesson)))
      .catch(() => {}); // no storage on this browser: nothing can be waiting
    return () => {
      live = false;
    };
  }, [queue, syncState, lesson]);

  const mark = (status: LessonMark) =>
    start(async () => {
      setError(null);
      try {
        const res = await engine.callOrQueue("dr_mark_lesson", { p_lesson: lesson, p_status: status, p_label: student });
        if (res.status === "rejected") setError(tErr(drivingErrorKey(res.error.message)));
        else if (res.status === "ok") router.refresh();
        else setWaiting(status);
      } catch (e) {
        setError(tErr(e instanceof QueueClosedError ? "locked" : "generic"));
      }
    });

  if (waiting)
    return (
      <div className="grid gap-2 print:hidden">
        <p role="status" className="text-sm font-medium">{t("waiting", { status: t(`status.${waiting}`) })}</p>
        {waiting === "attended" ? <SkillPicker lesson={lesson} student={student} skills={[]} /> : null}
      </div>
    );
  const started = Date.parse(startsAt) <= now;
  return (
    <div className="grid gap-2 print:hidden">
      <div className="flex flex-wrap gap-2">
        {started ? (
          <>
            {marked === "attended" ? null : <Button type="button" size="sm" variant="secondary" className="h-11 min-w-16" disabled={pending} onClick={() => mark("attended")}>{t("attended")}</Button>}
            {marked === "missed" ? null : <Button type="button" size="sm" variant="outline" className="h-11 min-w-16" disabled={pending} onClick={() => mark("missed")}>{t("missed")}</Button>}
          </>
        ) : null}
        <Button type="button" size="sm" variant="outline" className="h-11 min-w-16" disabled={pending} onClick={() => mark("cancelled")}>{t("cancel")}</Button>
      </div>
      {error ? <p role="alert" className="text-sm text-destructive">{error}</p> : null}
    </div>
  );
}
