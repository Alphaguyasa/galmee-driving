import Link from "next/link";
import { getLocale, getTranslations } from "next-intl/server";
import { ChevronLeft, ChevronRight } from "lucide-react";
import { SelectField } from "@/components/driving/fields";
import { MarkSeveral } from "@/components/driving/mark-several";
import { LessonRow } from "@/components/driving/lesson-row";
import { PrintButton } from "@/components/driving/print-button";
import { Button, buttonVariants } from "@/components/ui/button";
import type { Locale } from "@/i18n/config";
import { addDays, addisDay, addisTime } from "@/lib/addis-time";
import { formatEthiopianDate } from "@/lib/ethiopian-date";
import { cn } from "@/lib/utils";
import { countUnmarkedLessons, listInstructors, listLessonsForDay, listVehicles } from "@/server/dal/driving";
import { canMoveLessons } from "@/server/dal/lesson-moves";
import { getInstructorLinks } from "@/server/dal/instructor-accounts";
import { getSession } from "@/server/dal/session";
import { day as dayParam, uuidParam } from "@/server/validation";

export default async function SchedulePage({ searchParams }: { searchParams: Promise<{ day?: string; instructor?: string; vehicle?: string }> }) {
  const sp = await searchParams;
  const today = addisDay();
  const day = dayParam.safeParse(sp.day).success ? sp.day! : today;
  const instructor = uuidParam.safeParse(sp.instructor).success ? sp.instructor : undefined;
  const vehicle = uuidParam.safeParse(sp.vehicle).success ? sp.vehicle : undefined;
  const [t, tMsg, locale, lessons, instructors, vehicles, links, unmarked, { profile }, canMove] = await Promise.all([
    getTranslations("schedule"),
    getTranslations("phoneReminders"),
    getLocale() as Promise<Locale>,
    listLessonsForDay(day, instructor, vehicle),
    listInstructors(),
    listVehicles(),
    getInstructorLinks(),
    countUnmarkedLessons(today),
    getSession(),
    canMoveLessons(),
  ]);
  // eslint-disable-next-line react-hooks/purity -- a server component renders once per request; attendance buttons depend on the current time
  const now = Date.now();

  const link = (d: string) => {
    const params = new URLSearchParams({ day: d });
    if (instructor) params.set("instructor", instructor);
    if (vehicle) params.set("vehicle", vehicle);
    return `/schedule?${params}`;
  };

  return (
    <div className="grid max-w-2xl gap-4">
      <h1 className="text-[1.5625rem] leading-tight font-bold">{t("title")}</h1>
      {links.mine ? (
        instructor === links.mine ? (
          <Link href={`/schedule?day=${day}`} className="inline-flex min-h-11 w-fit items-center rounded-md border bg-card px-4 text-sm font-semibold hover:bg-muted">
            {t("allLessons")}
          </Link>
        ) : (
          <Link href={`/schedule?day=${day}&instructor=${links.mine}`} className="inline-flex min-h-11 w-fit items-center rounded-md border border-primary bg-primary px-4 text-sm font-semibold text-primary-foreground">
            {t("myLessons")}
          </Link>
        )
      ) : null}
      <div className="flex flex-wrap gap-x-5 print:hidden">
        <Link href={`/schedule/week?day=${day}`} prefetch={false} className="inline-flex min-h-11 items-center text-sm font-semibold underline underline-offset-4">{t("weekLink")}</Link>
        <Link href="/messages" prefetch={false} className="inline-flex min-h-11 items-center text-sm font-semibold underline underline-offset-4">{tMsg("link")}</Link>
        {unmarked > 0 ? <Link href="/schedule/unmarked" prefetch={false} className="inline-flex min-h-11 items-center text-sm font-semibold text-owed underline underline-offset-4">{t("unmarkedLink", { count: unmarked })}</Link> : null}
      </div>
      <div className="flex items-center justify-between gap-2">
        <Link href={link(addDays(day, -1))} aria-label={t("previous")} className={cn(buttonVariants({ variant: "outline", size: "icon" }), "print:hidden")}>
          <ChevronLeft aria-hidden />
        </Link>
        <div className="text-center">
          <p className="num font-semibold">{formatEthiopianDate(day, locale)}</p>
          {day !== today ? (
            <Link href={link(today)} className="text-sm underline underline-offset-4">
              {t("today")}
            </Link>
          ) : (
            <p className="text-sm text-muted-foreground print:hidden">{t("today")}</p>
          )}
        </div>
        <Link href={link(addDays(day, 1))} aria-label={t("next")} className={cn(buttonVariants({ variant: "outline", size: "icon" }), "print:hidden")}>
          <ChevronRight aria-hidden />
        </Link>
      </div>

      <form action="/schedule" className="print:hidden grid gap-3 sm:grid-cols-[1fr_1fr_auto] sm:items-end">
        <input type="hidden" name="day" value={day} />
        <SelectField name="instructor" label={t("instructor")} defaultValue={instructor ?? ""} options={[{ value: "", label: t("all") }, ...instructors.map((i) => ({ value: i.id, label: i.name }))]} />
        <SelectField name="vehicle" label={t("vehicle")} defaultValue={vehicle ?? ""} options={[{ value: "", label: t("all") }, ...vehicles.map((v) => ({ value: v.id, label: v.plate }))]} />
        <Button type="submit" variant="outline">
          {t("apply")}
        </Button>
      </form>

      {canMove && instructor && day >= today && lessons.some((l) => l.status === "scheduled" && Date.parse(l.ends_at) > now) ? (
        <Link href={`/schedule/cover?day=${day}&instructor=${instructor}`} prefetch={false} className={cn(buttonVariants({ variant: "outline" }), "h-auto min-h-11 w-fit bg-card whitespace-normal print:hidden")}>
          {t("notComing")}
        </Link>
      ) : null}

      {lessons.length === 0 ? (
        <p className="text-muted-foreground">{t("empty")}</p>
      ) : (
        <>
          <div className="print:hidden">
            <PrintButton label={t("print")} />
          </div>
          <MarkSeveral lessons={lessons.filter((l) => l.status === "scheduled" && Date.parse(l.ends_at) <= now).map((l) => ({ id: l.id, student: l.student_name, when: addisTime(l.starts_at) }))} />
          <ul className="print:hidden">
            {lessons.map((l) => (
              <LessonRow key={l.id} lesson={l} showStudent now={now} canManage={profile.role !== "staff"} canMove={canMove} />
            ))}
          </ul>
          {/* On paper: a list for the car park, with room to sign. */}
          <table className="hidden w-full border-collapse text-left text-sm print:table">
            <thead>
              <tr>
                {["time", "student", "instructor", "vehicle", "signature"].map((k) => (
                  <th key={k} scope="col" className="border border-black px-2 py-1">{t(k)}</th>
                ))}
              </tr>
            </thead>
            <tbody>
              {lessons.map((l) => (
                <tr key={l.id} className="break-inside-avoid">
                  <td className="num border border-black px-2 py-3 whitespace-nowrap">{addisTime(l.starts_at)}–{addisTime(l.ends_at)}</td>
                  <td className="border border-black px-2 py-3">{l.student_name}</td>
                  <td className="border border-black px-2 py-3">{l.instructor_name}</td>
                  <td className="num border border-black px-2 py-3">{l.vehicle_plate ?? ""}</td>
                  <td className="w-1/4 border border-black px-2 py-3" />
                </tr>
              ))}
            </tbody>
          </table>
        </>
      )}
    </div>
  );
}
