import Link from "next/link";
import { getLocale, getTranslations } from "next-intl/server";
import { MarkSeveral } from "@/components/driving/mark-several";
import { LessonRow } from "@/components/driving/lesson-row";
import type { Locale } from "@/i18n/config";
import { addisDay, addisTime } from "@/lib/addis-time";
import { formatEthiopianDate } from "@/lib/ethiopian-date";
import { listUnmarkedLessons } from "@/server/dal/driving";
import { getSession } from "@/server/dal/session";

/** Lessons of earlier days nobody marked: until then they count neither as attended nor as missed. */
export default async function UnmarkedPage() {
  const [t, locale, lessons, { profile }] = await Promise.all([getTranslations("schedule"), getLocale() as Promise<Locale>, listUnmarkedLessons(addisDay()), getSession()]);
  // eslint-disable-next-line react-hooks/purity -- a server component renders once per request; attendance buttons depend on the current time
  const now = Date.now();
  const days = [...new Set(lessons.map((l) => addisDay(l.starts_at)))];
  return (
    <div className="grid max-w-2xl gap-4">
      <div className="grid gap-1">
        <Link href="/schedule" className="inline-flex min-h-11 w-fit items-center text-sm font-semibold underline underline-offset-4">{t("backToDay")}</Link>
        <h1 className="text-[1.5625rem] leading-tight font-bold">{t("unmarkedTitle")}</h1>
        <p className="text-muted-foreground">{t("unmarkedHint")}</p>
      </div>
      {lessons.length === 0 ? <p>{t("unmarkedNone")}</p> : null}
      {days.map((d) => (
        <section key={d} aria-labelledby={`d-${d}`}>
          <h2 id={`d-${d}`} className="num font-semibold">{formatEthiopianDate(d, locale)}</h2>
          <MarkSeveral lessons={lessons.filter((l) => addisDay(l.starts_at) === d).map((l) => ({ id: l.id, student: l.student_name, when: addisTime(l.starts_at) }))} />
          <ul>
            {lessons.filter((l) => addisDay(l.starts_at) === d).map((l) => <LessonRow key={l.id} lesson={l} showStudent now={now} canManage={profile.role !== "staff"} />)}
          </ul>
        </section>
      ))}
    </div>
  );
}
