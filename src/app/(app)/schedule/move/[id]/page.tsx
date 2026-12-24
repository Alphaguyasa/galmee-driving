import Link from "next/link";
import { notFound } from "next/navigation";
import { getLocale, getTranslations } from "next-intl/server";
import { moveLessonAction } from "@/actions/lesson-moves";
import { ActionForm } from "@/components/driving/action-form";
import { BookingFields } from "@/components/driving/booking-fields";
import type { Locale } from "@/i18n/config";
import { addisDay, addisTime } from "@/lib/addis-time";
import { formatEthiopianDate } from "@/lib/ethiopian-date";
import { listInstructors, listVehicles } from "@/server/dal/driving";
import { canMoveLessons, getLesson } from "@/server/dal/lesson-moves";
import { uuidParam } from "@/server/validation";

/** One lesson at another time, with another instructor or another car. It stays the same lesson of the course. */
export default async function MoveLessonPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  if (!uuidParam.safeParse(id).success || !(await canMoveLessons())) notFound();
  const [lesson, instructors, vehicles, t, ts, locale] = await Promise.all([getLesson(id), listInstructors(), listVehicles(), getTranslations("cover"), getTranslations("student"), getLocale() as Promise<Locale>]);
  if (!lesson || lesson.status !== "scheduled") notFound();
  const day = addisDay(lesson.starts_at);
  const today = addisDay();
  return (
    <div className="grid max-w-md gap-4">
      <div className="grid gap-1">
        <Link href={`/schedule?day=${day}`} className="inline-flex min-h-11 w-fit items-center text-sm font-semibold underline underline-offset-4">{t("back")}</Link>
        <h1 className="text-[1.5625rem] leading-tight font-bold">{t("moveTitle")}</h1>
        <p className="font-semibold break-words">{lesson.student_name}</p>
        <p className="num text-muted-foreground">
          {[formatEthiopianDate(day, locale), addisTime(lesson.starts_at), lesson.instructor_name, lesson.vehicle_plate].filter(Boolean).join(" · ")}
        </p>
      </div>
      <ActionForm action={moveLessonAction} submitLabel={t("moveSave")} className="grid gap-3">
        <input type="hidden" name="lesson" value={lesson.id} />
        <BookingFields
          booked={0}
          moving={lesson.id}
          firstDay={day > today ? day : today}
          firstTime={addisTime(lesson.starts_at)}
          firstInstructor={lesson.instructor_id}
          firstVehicle={lesson.vehicle_id ?? ""}
          minutes={Math.round((Date.parse(lesson.ends_at) - Date.parse(lesson.starts_at)) / 60_000)}
          instructors={instructors.filter((i) => i.active || i.id === lesson.instructor_id).map((i) => ({ value: i.id, label: i.name }))}
          vehicles={[{ value: "", label: ts("noVehicle") }, ...vehicles.filter((v) => v.active || v.id === lesson.vehicle_id).map((v) => ({ value: v.id, label: [v.plate, v.label].filter(Boolean).join(" ") }))]}
        />
      </ActionForm>
    </div>
  );
}
