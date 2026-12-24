import { getLocale, getTranslations } from "next-intl/server";
import Link from "next/link";
import { Car, UserRound } from "lucide-react";
import { LessonMarks } from "@/components/driving/lesson-marks";
import { SkillPicker } from "@/components/driving/skill-picker";
import type { Locale } from "@/i18n/config";
import { addisDay, addisTime } from "@/lib/addis-time";
import { formatEthiopianDate } from "@/lib/ethiopian-date";
import type { LessonRow as Lesson } from "@/server/dal/driving";

export async function LessonRow({ lesson, showStudent, showDate, now, canManage = false, canMove = false }: { /** The database can move a lesson. */ canMove?: boolean; lesson: Lesson; showStudent?: boolean; showDate?: boolean; now: number; /** Owner and managers may put a wrong mark right. */ canManage?: boolean }) {
  const [t, locale] = await Promise.all([getTranslations("lessons"), getLocale() as Promise<Locale>]);
  const open = lesson.status === "scheduled";
  return (
    <li className="grid gap-2 border-b py-3">
      <div className="flex items-baseline justify-between gap-3">
        <div className="min-w-0">
          <span className="num font-semibold">{addisTime(lesson.starts_at)}</span>
          {showDate ? <span className="ml-2 text-sm text-muted-foreground">{formatEthiopianDate(addisDay(lesson.starts_at), locale, { withEra: false })}</span> : null}
          {showStudent ? (
            <Link href={`/students/${lesson.enrollment_id}`} className="ml-2 font-medium underline-offset-4 hover:underline">
              {lesson.student_name}
            </Link>
          ) : null}
        </div>
        <span className={lesson.status === "missed" ? "shrink-0 text-sm font-medium text-destructive" : "shrink-0 text-sm text-muted-foreground"}>{t(`status.${lesson.status}`)}</span>
      </div>
      <div className="flex flex-wrap gap-x-4 gap-y-1 text-sm text-muted-foreground">
        <span className="inline-flex items-center gap-1">
          <UserRound aria-hidden className="size-4" />
          {lesson.instructor_name}
        </span>
        {lesson.vehicle_plate ? (
          <span className="num inline-flex items-center gap-1">
            <Car aria-hidden className="size-4" />
            {lesson.vehicle_plate}
          </span>
        ) : null}
      </div>
      {open ? <LessonMarks lesson={lesson.id} student={lesson.student_name} startsAt={lesson.starts_at} renderedAt={now} /> : null}
      {open && canMove && Date.parse(lesson.ends_at) > now ? (
        <Link href={`/schedule/move/${lesson.id}`} prefetch={false} className="inline-flex min-h-11 w-fit items-center text-sm font-semibold underline underline-offset-4 print:hidden">
          {t("move")}
          <span className="sr-only"> ({lesson.student_name}, {addisTime(lesson.starts_at)})</span>
        </Link>
      ) : null}
      {lesson.status === "attended" ? <div className="print:hidden"><SkillPicker lesson={lesson.id} student={lesson.student_name} skills={lesson.skills} /></div> : null}
      {canManage && (lesson.status === "attended" || lesson.status === "missed") ? (
        <details className="print:hidden">
          <summary className="inline-flex min-h-11 cursor-pointer items-center text-sm text-muted-foreground underline underline-offset-4">{t("wrongMark")}</summary>
          <LessonMarks lesson={lesson.id} student={lesson.student_name} startsAt={lesson.starts_at} renderedAt={now} marked={lesson.status} />
        </details>
      ) : null}
    </li>
  );
}
