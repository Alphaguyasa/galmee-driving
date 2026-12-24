import Link from "next/link";
import { getLocale, getTranslations } from "next-intl/server";
import { ChevronLeft, MessageSquareText } from "lucide-react";
import { EmptyState } from "@/components/galmee/empty-state";
import { PhoneMessages } from "@/components/galmee/phone-messages";
import type { Locale } from "@/i18n/config";
import { addisDay } from "@/lib/addis-time";
import { formatEthiopianDate } from "@/lib/ethiopian-date";
import { saidTime, type PhoneMessageGroup } from "@/lib/galmee/phone-messages";
import { formatBirr } from "@/lib/money";
import { listPhoneReminders } from "@/server/dal/phone-reminders";
import { getSession } from "@/server/dal/session";

/** Reminders written and ready, sent from the office phone one tap at a time: lessons, money, exams, students who stopped coming. */
export default async function MessagesPage() {
  const today = addisDay();
  const [{ tenant, userId }, r, t, tExams, locale] = await Promise.all([getSession(), listPhoneReminders(today), getTranslations("phoneReminders"), getTranslations("exams"), getLocale() as Promise<Locale>]);
  const day = (d: string) => formatEthiopianDate(d, locale, { withEra: false });
  const birr = (n: number) => formatBirr(n, locale);
  const wrap = (name: string, body: string) => t("text", { school: tenant.name, name, body });

  const groups: PhoneMessageGroup[] = [
    {
      title: r.lessonDay ? t("lessons", { date: day(r.lessonDay) }) : "",
      rows: r.lessons.map((l) => {
        const times = l.times.map((x) => saidTime(x, locale)).join(", ");
        return { key: `lesson:${l.id}:${r.lessonDay}`, name: l.name, detail: `${times} · ${l.instructor}`, phone: l.phone, text: wrap(l.name, t("lessonText", { date: day(r.lessonDay!), times, instructor: l.instructor })) };
      }),
    },
    {
      title: r.lessonDay ? t("instructors", { date: day(r.lessonDay) }) : "",
      rows: r.instructors.map((i) => ({
        // Booked or moved since it was sent: the plan is another one and shows as not sent.
        key: `plan:${i.id}:${r.lessonDay}:${i.lessons.map((l) => `${l.time}${l.student}`).join(",")}`,
        name: i.name,
        detail: t("lessonCount", { count: i.lessons.length }),
        phone: i.phone,
        text: [`${tenant.name}: ${i.name}, ${day(r.lessonDay!)}`, ...i.lessons.map((l) => [saidTime(l.time, locale), l.student, l.plate].filter(Boolean).join(" · "))].join("\n"),
      })),
    },
    {
      title: t("money"),
      rows: r.money.map((m) => ({
        // A new week, a new reminder: someone who is late for a month is asked more than once.
        key: `money:${m.key}:${today.slice(0, 7)}:${Math.floor(Number(today.slice(8)) / 7)}`,
        name: m.name,
        detail: `${birr(m.amount)} · ${t(m.late ? "lateSince" : "dueOn", { date: day(m.dueOn) })}`,
        phone: m.phone,
        text: wrap(m.name, t(m.late ? "lateText" : "dueText", { amount: birr(m.amount), date: day(m.dueOn) })),
      })),
    },
    {
      title: t("exams"),
      rows: r.exams.map((x) => ({
        key: `exam:${x.examId}:${x.examOn}`,
        name: x.name,
        detail: [tExams(`kinds.${x.kind}`), day(x.examOn), x.place].filter(Boolean).join(" · "),
        phone: x.phone,
        text: wrap(x.name, t(x.place ? "examTextPlace" : "examText", { exam: tExams(`kinds.${x.kind}`), date: day(x.examOn), place: x.place ?? "" })),
      })),
    },
    {
      title: t("retakes"),
      rows: r.retakes.map((x) => ({
        key: `retake:${x.id}:${x.kind}:${today.slice(0, 7)}`,
        name: x.name,
        detail: `${tExams(`kinds.${x.kind}`)} · ${tExams("failedOn", { date: day(x.failedOn) })}`,
        phone: x.phone,
        text: wrap(x.name, t("retakeText", { exam: tExams(`kinds.${x.kind}`) })),
      })),
    },
    {
      title: t("unsent"),
      rows: r.unsent.map((s) => ({ key: `unsent:${s.id}:${today.slice(0, 7)}`, name: s.name, detail: t("unsentDetail"), phone: s.phone, text: wrap(s.name, t("unsentText")) })),
    },
    {
      title: t("idle"),
      rows: r.idle.map((s) => ({ key: `idle:${s.id}:${today.slice(0, 7)}`, name: s.name, detail: t("idleLeft", { count: s.left }), phone: s.phone, text: wrap(s.name, t("idleText", { count: s.left })) })),
    },
  ].filter((g) => g.rows.length > 0);

  return (
    <div className="grid max-w-2xl grid-cols-1 gap-5">
      <div className="grid gap-1">
        <Link href="/schedule" className="inline-flex min-h-11 w-fit items-center gap-1 text-sm font-medium text-primary">
          <ChevronLeft className="size-4" aria-hidden />
          {t("back")}
        </Link>
        <h1 className="text-[1.5625rem] leading-tight font-bold">{t("title")}</h1>
      </div>
      {groups.length === 0 ? <EmptyState icon={MessageSquareText} message={t("empty")} /> : <PhoneMessages groups={groups} scope={`driving:${tenant.id}:${userId}`} today={today} lang={locale} />}
    </div>
  );
}
