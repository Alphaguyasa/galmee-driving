import Link from "next/link";
import { notFound } from "next/navigation";
import { getLocale, getTranslations } from "next-intl/server";
import { CoverForm } from "@/components/driving/cover-form";
import type { Locale } from "@/i18n/config";
import { addisDay, addisTime } from "@/lib/addis-time";
import { formatEthiopianDate } from "@/lib/ethiopian-date";
import { listInstructors, listLessonsForDay } from "@/server/dal/driving";
import { canMoveLessons } from "@/server/dal/lesson-moves";
import { day as dayParam, uuidParam } from "@/server/validation";

/** An instructor is not coming: his lessons of the day go to who is free, before the students stand in the car park. */
export default async function CoverPage({ searchParams }: { searchParams: Promise<{ day?: string; instructor?: string }> }) {
  const sp = await searchParams;
  const today = addisDay();
  if (!uuidParam.safeParse(sp.instructor).success || !(await canMoveLessons())) notFound();
  const day = dayParam.safeParse(sp.day).success && sp.day! >= today ? sp.day! : today;
  const [t, locale, instructors, lessons] = await Promise.all([getTranslations("cover"), getLocale() as Promise<Locale>, listInstructors(), listLessonsForDay(day)]);
  const away = instructors.find((i) => i.id === sp.instructor);
  if (!away) notFound();
  // eslint-disable-next-line react-hooks/purity -- a server component renders once per request; lessons that are over stay with who gave them
  const now = Date.now();
  const open = lessons.filter((l) => l.instructor_id === away.id && l.status === "scheduled" && Date.parse(l.ends_at) > now);
  const back = `/schedule?day=${day}`;
  return (
    <div className="grid max-w-2xl gap-4">
      <div className="grid gap-1">
        <Link href={`${back}&instructor=${away.id}`} className="inline-flex min-h-11 w-fit items-center text-sm font-semibold underline underline-offset-4">{t("back")}</Link>
        <h1 className="text-[1.5625rem] leading-tight font-bold break-words">{t("title", { name: away.name })}</h1>
        <p className="num">{formatEthiopianDate(day, locale)}</p>
        <p className="text-muted-foreground">{t("hint")}</p>
      </div>
      {open.length === 0 ? (
        <p>{t("none")}</p>
      ) : (
        <CoverForm
          key={`${day}${away.id}`}
          back={back}
          open={open.map((l) => ({ id: l.id, instructor_id: l.instructor_id, starts_at: l.starts_at, ends_at: l.ends_at, student: l.student_name, enrollment: l.enrollment_id, plate: l.vehicle_plate, time: `${addisTime(l.starts_at)}–${addisTime(l.ends_at)}` }))}
          day={lessons.map(({ id, instructor_id, starts_at, ends_at }) => ({ id, instructor_id, starts_at, ends_at }))}
          instructors={instructors.filter((i) => i.active && i.id !== away.id).map(({ id, name }) => ({ id, name }))}
        />
      )}
    </div>
  );
}
