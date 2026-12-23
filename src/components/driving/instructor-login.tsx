"use client";

import { useState, useTransition } from "react";
import { useTranslations } from "next-intl";
import { linkInstructorAction } from "@/actions/instructor-accounts";
import type { MemberChoice } from "@/server/dal/instructor-accounts";
import { steadily } from "@/lib/galmee/steady";

/** Which staff login belongs to this instructor, so they can open "my lessons". Saves on change. */
export function InstructorLogin({ instructorId, instructorName, userId, members }: { instructorId: string; instructorName: string; userId: string | null; members: MemberChoice[] }) {
  const t = useTranslations("settings");
  const [value, setValue] = useState(userId ?? "");
  const [msg, setMsg] = useState<{ ok: boolean; text: string } | null>(null);
  const [pending, start] = useTransition();
  const id = `login-${instructorId}`;
  return (
    <div className="grid gap-1">
      <label htmlFor={id} className="text-xs text-muted-foreground">
        {t("instructorLogin")}
      </label>
      <select
        id={id}
        value={value}
        disabled={pending}
        aria-label={t("instructorLoginFor", { name: instructorName })}
        className="h-11 w-full min-w-0 rounded-md border bg-background px-3"
        onChange={(e) => {
          const next = e.target.value;
          const before = value;
          setValue(next);
          setMsg(null);
          start(steadily(async () => {
            const r = await linkInstructorAction({ instructorId, userId: next || null });
            if (r.ok) setMsg({ ok: true, text: t("instructorLoginSaved") });
            else {
              setValue(before);
              setMsg({ ok: false, text: t(`instructorLoginError.${r.code}`) });
            }
          }));
        }}
      >
        <option value="">{t("instructorLoginNone")}</option>
        {members.map((m) => (
          <option key={m.userId} value={m.userId}>
            {m.name}
          </option>
        ))}
      </select>
      {msg ? (
        <p role={msg.ok ? "status" : "alert"} className={msg.ok ? "text-xs text-muted-foreground" : "text-xs font-semibold text-urgent"}>
          {msg.text}
        </p>
      ) : null}
    </div>
  );
}
