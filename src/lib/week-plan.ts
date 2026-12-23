import { addDays, addisDay } from "./addis-time";

export type PlanLesson = { instructor_id: string; starts_at: string; status: string };
export type PlanCell = { total: number; attended: number; missed: number };
export type PlanRow = { id: string; name: string; days: PlanCell[]; total: number };

/** The Monday of the week a day is in. */
export function weekStart(day: string): string {
  return addDays(day, -((new Date(`${day}T12:00:00Z`).getUTCDay() + 6) % 7));
}

/** How many lessons each instructor has on each day of the week from `monday`; those switched off only when they have any. */
export function weekPlan(monday: string, lessons: readonly PlanLesson[], instructors: readonly { id: string; name: string; active: boolean }[]): { days: string[]; rows: PlanRow[]; perDay: number[] } {
  const days = Array.from({ length: 7 }, (_, i) => addDays(monday, i));
  const rows = new Map(instructors.map((i) => [i.id, { id: i.id, name: i.name, active: i.active, total: 0, days: days.map((): PlanCell => ({ total: 0, attended: 0, missed: 0 })) }]));
  for (const l of lessons) {
    const row = rows.get(l.instructor_id);
    const cell = row?.days[days.indexOf(addisDay(l.starts_at))];
    if (!row || !cell || l.status === "cancelled") continue;
    cell.total++;
    row.total++;
    if (l.status === "attended") cell.attended++;
    if (l.status === "missed") cell.missed++;
  }
  const shown = [...rows.values()].filter((r) => r.active || r.total > 0);
  return {
    days,
    rows: shown.map(({ id, name, days: d, total }) => ({ id, name, days: d, total })),
    perDay: days.map((_, i) => shown.reduce((n, r) => n + r.days[i].total, 0)),
  };
}
