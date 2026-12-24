"use client";

import { useEffect, useState } from "react";
import { useTranslations } from "next-intl";
import { DateField, selectClass } from "@/components/driving/fields";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { addDays, addisInstant } from "@/lib/addis-time";
import { freeTimes, type Busy } from "@/lib/free-times";
import { createClient } from "@/lib/supabase/client";
import { cn } from "@/lib/utils";

type Option = { value: string; label: string };
type Found = { key: string; busy: Busy[]; at: number } | { key: string; failed: true };

/** Day, time, instructor and car of a lesson, with the times at which both are free to tap. */
export function BookingFields({ booked, moving, firstDay, firstTime = "08:00", firstInstructor, firstVehicle = "", minutes, instructors, vehicles }: { /** A lesson that is being moved: its own hours are not in its way. */ moving?: string; firstTime?: string; firstInstructor?: string; firstVehicle?: string; /** Changes when a lesson was booked, so the free times are asked again. */ booked: number; firstDay: string; minutes: number; instructors: Option[]; vehicles: Option[] }) {
  const t = useTranslations("student");
  const [day, setDay] = useState(firstDay);
  const [time, setTime] = useState(firstTime);
  const [instructor, setInstructor] = useState(firstInstructor ?? instructors[0]?.value ?? "");
  const [vehicle, setVehicle] = useState(firstVehicle);
  const [found, setFound] = useState<Found | null>(null);
  const key = `${day}|${instructor}|${vehicle}|${booked}`;

  useEffect(() => {
    if (!instructor) return;
    let live = true;
    const who = vehicle ? `instructor_id.eq.${instructor},vehicle_id.eq.${vehicle}` : `instructor_id.eq.${instructor}`;
    createClient()
      .from("dr_lesson_board")
      .select("id, starts_at, ends_at")
      .gte("starts_at", addisInstant(day, "00:00"))
      .lt("starts_at", addisInstant(addDays(day, 1), "00:00"))
      .neq("status", "cancelled")
      .or(who)
      .limit(200)
      .then(({ data, error }) => {
        if (!live) return;
        setFound(error || !data ? { key, failed: true } : { key, busy: (data as (Busy & { id: string })[]).filter((l) => l.id !== moving), at: Date.now() });
      });
    return () => {
      live = false;
    };
  }, [day, instructor, vehicle, key, moving]);

  // An answer for another day or person says nothing about this one.
  const current = found?.key === key ? found : null;
  const free = current && "busy" in current ? freeTimes(day, minutes, current.busy, current.at) : null;

  return (
    <>
      <div className="grid gap-2">
        <Label htmlFor="instructor">{t("instructor")}</Label>
        <select id="instructor" name="instructor" value={instructor} onChange={(e) => setInstructor(e.target.value)} className={selectClass}>
          {instructors.map((o) => <option key={o.value} value={o.value}>{o.label}</option>)}
        </select>
      </div>
      <div className="grid gap-2">
        <Label htmlFor="vehicle">{t("vehicle")}</Label>
        <select id="vehicle" name="vehicle" value={vehicle} onChange={(e) => setVehicle(e.target.value)} className={selectClass}>
          {vehicles.map((o) => <option key={o.value} value={o.value}>{o.label}</option>)}
        </select>
      </div>
      <DateField name="date" label={t("date")} defaultValue={firstDay} onDay={setDay} />
      <div className="grid gap-2">
        <Label htmlFor="time">{t("time")}</Label>
        <Input id="time" name="time" type="time" value={time} onChange={(e) => setTime(e.target.value)} required />
      </div>
      <div className="grid gap-2" role="group" aria-label={t("freeTimes")}>
        <p className="text-sm font-medium" aria-live="polite">{free ? t(free.length > 0 ? "freeTimes" : "noFreeTimes") : t(current ? "freeUnknown" : "freeLoading")}</p>
        {free && free.length > 0 ? (
          <div className="flex flex-wrap gap-2">
            {free.map((f) => (
              <button
                key={f}
                type="button"
                aria-pressed={f === time}
                onClick={() => setTime(f)}
                className={cn("num inline-flex h-11 items-center rounded-md border px-3 text-sm", f === time ? "border-primary bg-primary font-semibold text-primary-foreground" : "bg-background")}
              >
                {f}
              </button>
            ))}
          </div>
        ) : null}
      </div>
    </>
  );
}
