import { addDays } from "@/lib/addis-time";

/** How the lessons of one series follow each other. `workdays` leaves out Sundays. */
export const REPEATS = ["workdays", "second", "weekly"] as const;
export type Repeat = (typeof REPEATS)[number];
export const MAX_SERIES = 40;

const isSunday = (day: string) => new Date(`${day}T12:00:00Z`).getUTCDay() === 0;

/** The days of a series, the first one always as chosen. */
export function seriesDays(first: string, repeat: Repeat, count: number): string[] {
  const days = [first];
  while (days.length < Math.min(count, MAX_SERIES)) {
    let next = addDays(days[days.length - 1], repeat === "weekly" ? 7 : repeat === "second" ? 2 : 1);
    if (repeat === "workdays" && isSunday(next)) next = addDays(next, 1);
    days.push(next);
  }
  return days;
}
