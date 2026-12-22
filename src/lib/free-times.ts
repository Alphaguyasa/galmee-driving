import { addisInstant, addisTime } from "@/lib/addis-time";

/** Lessons are taught between these hours; another time can still be typed. */
export const TEACHING_DAY = { from: "06:00", to: "19:00" } as const;

export type Busy = { starts_at: string; ends_at: string };

/** Start times on a day at which a lesson of this length fits: nothing it needs is taken, and it is not already past. */
export function freeTimes(day: string, minutes: number, busy: readonly Busy[], now: number): string[] {
  const taken = busy.map((b) => [Date.parse(b.starts_at), Date.parse(b.ends_at)] as const);
  const end = Date.parse(addisInstant(day, TEACHING_DAY.to));
  const length = minutes * 60_000;
  // Half-hour steps, so a short lesson that ended at 09:30 does not hide 09:30.
  const step = 30 * 60_000;
  const out: string[] = [];
  for (let at = Date.parse(addisInstant(day, TEACHING_DAY.from)); at + length <= end; at += step) {
    if (at > now && !taken.some(([from, to]) => at < to && at + length > from)) out.push(addisTime(new Date(at)));
  }
  return out;
}
