/** What a month of teaching comes to for each instructor, with a rate the school types in. Nothing here is saved in the books. */
import { typedNumber } from "@/lib/galmee/typed-number";

export type TaughtLesson = { instructorId: string; startsAt: string; endsAt: string; status: string; day: string };
export type Teaching = { instructorId: string; name: string; lessons: number; hours: number; days: number; /** The student did not come; the instructor may have waited. */ missed: number };
export type PayWay = "lesson" | "hour";
export type Rates = { way: PayWay; rate: Record<string, string>; other: Record<string, string> };

export const noRates = (): Rates => ({ way: "lesson", rate: {}, other: {} });

/** Everyone who taught or is active, by name. Hours to one decimal. */
export function teachingOf(lessons: readonly TaughtLesson[], people: readonly { id: string; name: string; active: boolean }[]): Teaching[] {
  const by = new Map(people.map((p) => [p.id, { name: p.name, active: p.active, lessons: 0, minutes: 0, missed: 0, days: new Set<string>() }]));
  for (const l of lessons) {
    const p = by.get(l.instructorId);
    if (!p) continue;
    if (l.status === "missed") p.missed++;
    if (l.status !== "attended") continue;
    p.lessons++;
    p.minutes += Math.max(0, (Date.parse(l.endsAt) - Date.parse(l.startsAt)) / 60_000);
    p.days.add(l.day);
  }
  return [...by]
    .filter(([, p]) => p.active || p.lessons + p.missed > 0)
    .map(([instructorId, p]) => ({ instructorId, name: p.name, lessons: p.lessons, hours: Math.round((p.minutes / 60) * 10) / 10, days: p.days.size, missed: p.missed }))
    .sort((a, b) => a.name.localeCompare(b.name));
}

/** "-500" and "500" are both understood; empty is nothing; null when it cannot be read. */
export function signedAmount(text: string): number | null {
  const s = text.trim().replace(/^[−–]/, "-");
  if (s === "" || s === "-") return s === "" ? 0 : null;
  const n = typedNumber(s.replace(/^[+-]/, ""));
  return n === null ? null : s.startsWith("-") ? -n : n;
}

/** Rate times lessons (or hours) plus the other amount; null while the rate is missing or something cannot be read. */
export function payOf(t: Teaching, r: Rates): number | null {
  const rate = typedNumber(r.rate[t.instructorId] ?? "");
  const other = signedAmount(r.other[t.instructorId] ?? "");
  if (rate === null || other === null) return null;
  const units = r.way === "lesson" ? t.lessons : t.hours;
  return (Math.round(rate * units * 100) + Math.round(other * 100)) / 100;
}

/** The rates kept on this phone from last month. The other amounts are for one month only and are not kept. */
export function readRates(raw: string | null): Rates {
  try {
    const r = JSON.parse(raw ?? "null") as Partial<Rates> | null;
    const rate = Object.fromEntries(Object.entries(r?.rate ?? {}).filter((e): e is [string, string] => typeof e[1] === "string" && e[1].length <= 20));
    return { way: r?.way === "hour" ? "hour" : "lesson", rate, other: {} };
  } catch {
    return noRates();
  }
}
export const writeRates = (r: Rates): string => JSON.stringify({ way: r.way, rate: r.rate });
