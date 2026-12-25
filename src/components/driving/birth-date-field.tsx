"use client";

import { useState } from "react";
import { useLocale, useTranslations } from "next-intl";
import { selectClass } from "@/components/driving/fields";
import { Input } from "@/components/ui/input";
import { cn } from "@/lib/utils";
import type { Locale } from "@/i18n/config";
import { ageOn, birthDate, birthParts, type BirthParts } from "@/lib/birth-date";
import { formatEthiopianDate } from "@/lib/ethiopian-date";
import { addisDay, ETH_MONTHS } from "@/lib/galmee/eth-calendar";

/**
 * Birth date in the Ethiopian calendar. The year is typed, because a list of 80 years is slow on a phone.
 * The form gets the Gregorian day under `name`: "" when left empty, "?" when unfinished, so the server refuses it.
 */
export function BirthDateField({ name, defaultValue }: { name: string; defaultValue: string | null }) {
  const locale = useLocale() as Locale;
  const t = useTranslations("birth");
  const [parts, setParts] = useState<BirthParts>(() => birthParts(defaultValue));
  const value = birthDate(parts);
  const set = (patch: Partial<BirthParts>) => setParts((p) => ({ ...p, ...patch }));
  const finished = Boolean(parts.day && parts.month && parts.year.length >= 4);
  return (
    <fieldset className="grid gap-2">
      <legend className="mb-2 text-sm font-medium">{t("label")}</legend>
      <input type="hidden" name={name} value={value ?? "?"} />
      <div className="flex flex-wrap gap-2">
        <select aria-label={t("day")} className={cn(selectClass, "w-18 flex-none")} value={parts.day} onChange={(e) => set({ day: e.target.value })}>
          <option value="">{t("dayEmpty")}</option>
          {Array.from({ length: 30 }, (_, i) => <option key={i} value={i + 1}>{i + 1}</option>)}
        </select>
        <select aria-label={t("month")} className={cn(selectClass, "w-auto min-w-26 flex-1")} value={parts.month} onChange={(e) => set({ month: e.target.value })}>
          <option value="">{t("monthEmpty")}</option>
          {ETH_MONTHS[locale].map((m, i) => <option key={m} value={i + 1}>{m}</option>)}
        </select>
        <Input aria-label={t("year")} inputMode="numeric" maxLength={4} autoComplete="off" placeholder={t("yearEmpty")} value={parts.year} onChange={(e) => set({ year: e.target.value.replace(/\D/g, "") })} className="num w-22 flex-none" />
      </div>
      <p aria-live="polite" className={value === null && finished ? "text-sm font-semibold text-destructive" : "num text-sm text-muted-foreground"}>
        {value ? t("shown", { date: formatEthiopianDate(value, locale), age: ageOn(value, addisDay()) }) : value === null && finished ? t("wrong") : t("hint")}
      </p>
    </fieldset>
  );
}
