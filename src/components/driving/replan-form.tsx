"use client";

import { useState } from "react";
import { useTranslations } from "next-intl";
import { replanAction } from "@/actions/corrections";
import { ActionForm } from "@/components/driving/action-form";
import { DateField, selectClass } from "@/components/driving/fields";
import { BirrInput } from "@/components/galmee/birr-input";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { shareAmount } from "@/lib/galmee/balance-share";
import { typedNumber } from "@/lib/galmee/typed-number";
import { equalParts, MAX_PARTS, plannedParts } from "@/lib/replan";

const text = (cents: number) => String(cents / 100);

/** Other days, other parts or a lower price for what is still owed. The last part is worked out, so the sum is always right. */
export function ReplanForm({ enrollment, balance, open, today }: { enrollment: string; balance: number; open: { day: string; amount: number }[]; today: string }) {
  const t = useTranslations("replan");
  const birr = useTranslations("common")("birr");
  const [rows, setRows] = useState(() => {
    const start = open.length > 0 && open.length <= MAX_PARTS ? open.map((p) => ({ day: p.day < today ? today : p.day, amount: String(p.amount) })) : equalParts(balance, 1, today).map((p) => ({ day: p.day, amount: text(p.cents) }));
    return { made: 0, list: start };
  });
  const [discount, setDiscount] = useState("");
  const list = rows.list;
  const plan = plannedParts(balance, discount, list.map((r) => r.day), list.map((r) => r.amount));
  const off = typedNumber(discount) ?? 0;
  const early = list.some((r) => r.day < today);

  function split(count: number) {
    setRows((r) => ({ made: r.made + 1, list: equalParts(Math.max(balance - off, 0), count, r.list[0].day).map((p) => ({ day: p.day, amount: text(p.cents) })) }));
  }
  const change = (i: number, part: Partial<{ day: string; amount: string }>) => setRows((r) => ({ ...r, list: r.list.map((x, n) => (n === i ? { ...x, ...part } : x)) }));

  return (
    <ActionForm action={replanAction} submitLabel={t("save")} className="mt-3 grid gap-4">
      <input type="hidden" name="enrollment" value={enrollment} />
      <input type="hidden" name="parts" value={plan && !early ? JSON.stringify(plan.parts.map((p) => ({ due_on: p.day, amount: p.cents / 100 }))) : ""} />
      <div className="grid gap-2">
        <Label htmlFor="replan-discount">{t("discount")}</Label>
        <BirrInput id="replan-discount" name="discount" unitLabel={birr} value={discount} onChange={(e) => setDiscount(e.target.value)} />
      </div>
      {off > 0 ? (
        <div className="grid gap-2">
          <Label htmlFor="replan-reason">{t("reason")}</Label>
          <Input id="replan-reason" name="reason" required minLength={3} maxLength={200} autoComplete="off" />
        </div>
      ) : null}
      {off >= balance ? null : (
        <>
          <div className="grid gap-2">
            <Label htmlFor="replan-count">{t("count")}</Label>
            <select id="replan-count" value={list.length} onChange={(e) => split(Number(e.target.value))} className={selectClass}>
              {Array.from({ length: MAX_PARTS }, (_, i) => <option key={i} value={i + 1}>{i + 1}</option>)}
            </select>
          </div>
          <ol className="grid gap-4">
            {list.map((r, i) => {
              const last = i === list.length - 1;
              return (
                <li key={`${rows.made}-${i}`} className="grid gap-2 border-t pt-3">
                  <DateField name={`day${i}`} label={t("day", { n: i + 1 })} defaultValue={r.day} min={today} onDay={(day) => change(i, { day })} />
                  {last ? (
                    <p className="flex items-baseline justify-between gap-3 text-sm">
                      <span>{t(list.length > 1 ? "rest" : "all")}</span>
                      <span className="num font-semibold" aria-live="polite">{plan ? `${shareAmount(plan.parts[i].cents / 100)} ${birr}` : "–"}</span>
                    </p>
                  ) : (
                    <div className="grid gap-2">
                      <Label htmlFor={`replan-amount-${i}`}>{t("amount", { n: i + 1 })}</Label>
                      <BirrInput id={`replan-amount-${i}`} unitLabel={birr} value={r.amount} onChange={(e) => change(i, { amount: e.target.value })} required />
                    </div>
                  )}
                </li>
              );
            })}
          </ol>
        </>
      )}
      {!plan ? <p role="status" className="text-sm font-semibold text-owed">{t("mismatch", { amount: `${shareAmount(balance)} ${birr}` })}</p> : null}
    </ActionForm>
  );
}
