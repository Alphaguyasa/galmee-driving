import { shiftDay } from "@/lib/galmee/eth-calendar";
import { typedNumber } from "@/lib/galmee/typed-number";

/** What a student still owes, agreed again: other days, other parts, a lower price. All sums in cents, so nothing is lost to rounding. */
export const MAX_PARTS = 12;
export type Part = { day: string; cents: number };

const cents = (birr: number) => Math.round(birr * 100);

/** Equal whole-birr parts, one Ethiopian month (30 days) apart; the last takes what is left over. */
export function equalParts(birr: number, count: number, first: string): Part[] {
  const total = cents(birr);
  const each = Math.floor(total / count / 100) * 100;
  return Array.from({ length: count }, (_, i) => ({ day: shiftDay(first, 30 * i), cents: i === count - 1 ? total - each * (count - 1) : each }));
}

/** The parts as typed, the last one worked out from the rest. Null while something typed is no amount, or no money is left for the last. */
export function plannedParts(balance: number, discount: string, days: readonly string[], amounts: readonly string[]): { parts: Part[]; discount: number } | null {
  const off = discount.trim() === "" ? 0 : typedNumber(discount);
  if (off === null || off > balance) return null;
  let rest = cents(balance) - cents(off);
  if (rest === 0) return { parts: [], discount: off };
  const parts: Part[] = [];
  for (const [i, day] of days.entries()) {
    const typed = i === days.length - 1 ? rest / 100 : typedNumber(amounts[i] ?? "");
    if (typed === null || typed <= 0) return null;
    parts.push({ day, cents: cents(typed) });
    rest -= cents(typed);
  }
  return rest === 0 ? { parts, discount: off } : null;
}
