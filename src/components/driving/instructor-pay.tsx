"use client";

import { useCallback, useMemo, useState, useSyncExternalStore } from "react";
import { useTranslations } from "next-intl";
import { Printer } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { shareAmount } from "@/lib/galmee/balance-share";
import { payOf, readRates, signedAmount, writeRates, type Teaching } from "@/lib/instructor-pay";
import { cn } from "@/lib/utils";

const CHANGED = "galmee:instructor-rates";

/** One line per instructor: type the rate, see the pay, print the sheet and have it signed. Rates stay on this phone. */
export function InstructorPay({ rows, scope, business, month }: { rows: Teaching[]; scope: string; business: string; month: string }) {
  const t = useTranslations("instructorPay");
  const storeKey = `galmee_rates:${scope}`;
  const raw = useSyncExternalStore(
    useCallback((onChange) => {
      window.addEventListener(CHANGED, onChange);
      window.addEventListener("storage", onChange);
      return () => {
        window.removeEventListener(CHANGED, onChange);
        window.removeEventListener("storage", onChange);
      };
    }, []),
    useCallback(() => {
      try {
        return localStorage.getItem(storeKey);
      } catch {
        return null;
      }
    }, [storeKey]),
    () => null,
  );
  // Without storage the typed rates live here only.
  const [typed, setTyped] = useState<ReturnType<typeof readRates> | null>(null);
  const [other, setOther] = useState<Record<string, string>>({});
  const kept = useMemo(() => readRates(raw), [raw]);
  const rates = { ...(typed ?? kept), other };

  function change(part: Partial<Pick<typeof rates, "way" | "rate">>) {
    const next = { ...rates, ...part };
    setTyped(next);
    try {
      localStorage.setItem(storeKey, writeRates(next));
    } catch {
      // Private mode or full storage.
    }
  }
  const pays = rows.map((r) => ({ ...r, pay: payOf(r, rates) }));
  const known = pays.filter((r) => r.pay !== null);
  const total = known.reduce((s, r) => s + Math.round(r.pay! * 100), 0) / 100;
  const cell = "border border-foreground/60 px-2 py-1.5";

  return (
    <div className="grid grid-cols-1 gap-5">
      <div className="grid gap-4 print:hidden">
        <div role="group" aria-label={t("way")} className="grid grid-cols-2 gap-2">
          {(["lesson", "hour"] as const).map((w) => (
            <Button key={w} type="button" variant={rates.way === w ? "default" : "outline"} aria-pressed={rates.way === w} className="h-auto min-h-12 whitespace-normal" onClick={() => change({ way: w })}>
              {t(w === "lesson" ? "perLesson" : "perHour")}
            </Button>
          ))}
        </div>
        <ul className="grid gap-3">
          {pays.map((r) => {
            const otherText = other[r.instructorId] ?? "";
            return (
              <li key={r.instructorId}>
                <fieldset className="grid gap-3 rounded-md border bg-card p-3">
                  <legend className="sr-only">{r.name}</legend>
                  <div>
                    <p className="font-bold break-words">{r.name}</p>
                    <p className="num text-sm text-muted-foreground">
                      {t("taught", { lessons: r.lessons, hours: r.hours, days: r.days })}
                      {r.missed > 0 ? ` · ${t("missed", { count: r.missed })}` : ""}
                    </p>
                  </div>
                  <div className="grid grid-cols-2 gap-3">
                    <label className="grid gap-1.5 text-sm font-medium">
                      {t(rates.way === "lesson" ? "rateLesson" : "rateHour")}
                      <Input value={rates.rate[r.instructorId] ?? ""} inputMode="decimal" maxLength={20} autoComplete="off" className="num" onChange={(e) => change({ rate: { ...rates.rate, [r.instructorId]: e.target.value } })} />
                    </label>
                    <label className="grid gap-1.5 text-sm font-medium">
                      {t("other")}
                      <Input value={otherText} maxLength={20} autoComplete="off" className="num" aria-invalid={signedAmount(otherText) === null ? true : undefined} onChange={(e) => setOther((o) => ({ ...o, [r.instructorId]: e.target.value }))} />
                    </label>
                  </div>
                  <p aria-live="polite" className="num text-right text-lg font-bold">
                    {r.pay === null ? "–" : `${shareAmount(r.pay)} ${t("birr")}`}
                  </p>
                </fieldset>
              </li>
            );
          })}
        </ul>
        <p className="text-sm text-muted-foreground">{t("hint")}</p>
        <Button type="button" size="lg" className="min-h-12" disabled={known.length === 0} onClick={() => window.print()}>
          <Printer aria-hidden />
          {t("print")}
        </Button>
      </div>
      <article className="galmee-pay-sheet hidden gap-4 text-black print:grid">
        <header>
          <p className="text-xl font-bold break-words">{business}</p>
          <h2 className="text-lg font-bold">{t("title")}</h2>
          <p className="num">{month}</p>
        </header>
        <table className="w-full border-collapse text-sm">
          <thead>
            <tr>
              <th scope="col" className={cn(cell, "text-left")}>{t("name")}</th>
              <th scope="col" className={cn(cell, "text-right")}>{t(rates.way === "lesson" ? "lessons" : "hours")}</th>
              <th scope="col" className={cn(cell, "text-right")}>{t(rates.way === "lesson" ? "rateLesson" : "rateHour")}</th>
              <th scope="col" className={cn(cell, "text-right")}>{t("otherShort")}</th>
              <th scope="col" className={cn(cell, "text-right")}>{t("pay")}</th>
              <th scope="col" className={cn(cell, "w-1/4 text-left")}>{t("signature")}</th>
            </tr>
          </thead>
          <tbody>
            {known.map((r) => (
              <tr key={r.instructorId} className="break-inside-avoid">
                <th scope="row" className={cn(cell, "py-4 text-left font-medium")}>{r.name}</th>
                <td className={cn(cell, "num text-right")}>{rates.way === "lesson" ? r.lessons : r.hours}</td>
                <td className={cn(cell, "num text-right")}>{rates.rate[r.instructorId]}</td>
                <td className={cn(cell, "num text-right")}>{other[r.instructorId]?.trim() ? shareAmount(signedAmount(other[r.instructorId])!) : ""}</td>
                <td className={cn(cell, "num text-right font-bold")}>{shareAmount(r.pay!)}</td>
                <td className={cell} />
              </tr>
            ))}
            <tr className="break-inside-avoid">
              <th scope="row" colSpan={4} className={cn(cell, "text-right font-bold")}>{t("total")}</th>
              <td className={cn(cell, "num text-right font-bold")}>{shareAmount(total)}</td>
              <td className={cell} />
            </tr>
          </tbody>
        </table>
        <p className="mt-12 w-1/2 border-t border-black pt-1 text-sm">{t("approved")}</p>
      </article>
    </div>
  );
}
