"use client";

import { useEffect, useRef, useState } from "react";
import { useLocale, useTranslations } from "next-intl";
import { selectClass } from "@/components/driving/fields";
import { BirrInput } from "@/components/galmee/birr-input";
import { CashGiven } from "@/components/galmee/cash-given";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import type { Locale } from "@/i18n/config";
import { formatBirr } from "@/lib/money";

/** What a student pays: the part that is due or the whole rest in one tap, and the change to give back for cash. */
export function PayFields({ due, balance, methods, birr }: { due: number; balance: number; methods: { value: string; label: string }[]; birr: string }) {
  const t = useTranslations("student");
  const locale = useLocale() as Locale;
  const [text, setText] = useState("");
  const [method, setMethod] = useState("cash");
  const box = useRef<HTMLDivElement>(null);

  // The form empties itself after a recorded payment; what is kept here must follow.
  useEffect(() => {
    const form = box.current?.closest("form");
    const empty = () => {
      setText("");
      setMethod("cash");
    };
    form?.addEventListener("reset", empty);
    return () => form?.removeEventListener("reset", empty);
  }, []);

  const amount = /^\d{1,9}(\.\d{1,2})?$/.test(text.trim()) ? Number(text) : 0;
  const quick = [
    { amount: due, label: t("payDue", { amount: formatBirr(due, locale) }) },
    { amount: balance, label: t("payAll", { amount: formatBirr(balance, locale) }) },
  ].filter((q, i, all) => q.amount > 0 && q.amount <= balance && all.findIndex((x) => x.amount === q.amount) === i);

  return (
    <div ref={box} className="grid gap-3">
      <div className="grid gap-2">
        <Label htmlFor="amount">{t("amount")}</Label>
        <BirrInput id="amount" name="amount" required unitLabel={birr} value={text} onChange={(e) => setText(e.target.value.replace(/,/g, ""))} />
        <div className="flex flex-wrap gap-2">
          {quick.map((q) => (
            <Button key={q.amount} type="button" variant="outline" aria-pressed={amount === q.amount} className="h-auto min-h-11 whitespace-normal aria-pressed:border-primary aria-pressed:bg-accent" onClick={() => setText(String(q.amount))}>
              {q.label}
            </Button>
          ))}
        </div>
      </div>
      <div className="grid gap-2">
        <Label htmlFor="method">{t("method")}</Label>
        <select id="method" name="method" value={method} onChange={(e) => setMethod(e.target.value)} className={selectClass}>
          {methods.map((m) => (
            <option key={m.value} value={m.value}>
              {m.label}
            </option>
          ))}
        </select>
      </div>
      {method === "cash" && amount > 0 ? <CashGiven key={amount} total={amount} lang={locale} birr={(n) => formatBirr(n, locale)} /> : null}
      <div className="grid gap-2">
        <Label htmlFor="reference">{t("reference")}</Label>
        <Input id="reference" name="reference" maxLength={80} autoComplete="off" />
      </div>
    </div>
  );
}
