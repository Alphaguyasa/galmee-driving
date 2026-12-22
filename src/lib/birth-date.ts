import { addisDay, ethToIso, ethMonthDays, isoToEth } from "@/lib/galmee/eth-calendar";

export type BirthParts = { day: string; month: string; year: string };

const MAX_AGE = 100;

export function birthParts(iso: string | null): BirthParts {
  if (!iso) return { day: "", month: "", year: "" };
  const e = isoToEth(iso);
  return { day: String(e.day), month: String(e.month), year: String(e.year) };
}

/** The Gregorian day of an Ethiopian birth date; "" when nothing is filled in, null when unfinished or impossible. */
export function birthDate({ day, month, year }: BirthParts, today = addisDay()): string | null {
  if (!day && !month && !year.trim()) return "";
  const [d, m, y] = [Number(day), Number(month), /^\d{4}$/.test(year.trim()) ? Number(year) : NaN];
  const thisYear = isoToEth(today).year;
  if (!d || !m || !y || y > thisYear || y < thisYear - MAX_AGE || m > 13 || d > ethMonthDays(y, m)) return null;
  const iso = ethToIso({ year: y, month: m, day: d });
  return iso < today ? iso : null;
}

/** Full years on a day, counted in the Gregorian calendar as the exam rule in the database does. */
export function ageOn(birth: string, day: string): number {
  const [by, bm, bd] = birth.split("-").map(Number);
  const [y, m, d] = day.split("-").map(Number);
  return y - by - (m < bm || (m === bm && d < bd) ? 1 : 0);
}
