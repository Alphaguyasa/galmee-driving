import Link from "next/link";
import { notFound } from "next/navigation";
import { getLocale, getTranslations } from "next-intl/server";
import { CheckCircle2, Circle, FileText, MessageSquareText, ReceiptText } from "lucide-react";
import { addExamAction, bookLessonAction, documentAction, examResultAction, updateStudentAction } from "@/actions/driving";
import { addLessonsAction, cancelExamAction, moveExamAction, resumeStudentAction, stopStudentAction } from "@/actions/corrections";
import { birthDateAction } from "@/actions/exam-readiness";
import { CustomerTelegramCard } from "@/components/telegram/customer-telegram-card";
import { ActionForm } from "@/components/driving/action-form";
import { BookingFields } from "@/components/driving/booking-fields";
import { BirthDateField } from "@/components/driving/birth-date-field";
import { DateField, SelectField } from "@/components/driving/fields";
import { ScanUpload, ScanView } from "@/components/driving/document-scan";
import { ReplanForm } from "@/components/driving/replan-form";
import { LessonRow } from "@/components/driving/lesson-row";
import { PayFields } from "@/components/driving/pay-fields";
import { PayForm } from "@/components/driving/pay-form";
import { SkillProgress } from "@/components/driving/skill-progress";
import { ReadinessBadge } from "@/components/driving/readiness-badge";
import { ReadinessChips } from "@/components/driving/readiness-chips";
import { ReasonForm } from "@/components/driving/reason-form";
import { RoadLine } from "@/components/driving/road-line";
import { MoneySummaryCard } from "@/components/galmee/money-summary-card";
import { BirrInput } from "@/components/galmee/birr-input";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import type { Locale } from "@/i18n/config";
import { addDays, addisDay, addisTime } from "@/lib/addis-time";
import { STOP_REASONS } from "@/lib/corrections";
import { getPaperLocale } from "@/lib/paper-locale";
import { formatEthiopianDate } from "@/lib/ethiopian-date";
import { formatBirr } from "@/lib/money";
import { cn } from "@/lib/utils";
import { MAX_SERIES, REPEATS } from "@/lib/lesson-series";
import { missingCount } from "@/lib/exam-readiness";
import { requirementName } from "@/lib/galmee/exam-pack";
import { getBirthDate, listRequirements, readReadiness } from "@/server/dal/exam-readiness";
import { getCorrections } from "@/server/dal/corrections";
import { getStudent, listInstructors, listVehicles } from "@/server/dal/driving";
import { listStudentReminders } from "@/server/dal/reminders";
import { canMoveLessons } from "@/server/dal/lesson-moves";
import { listReplans } from "@/server/dal/replans";
import { getSession } from "@/server/dal/session";
import { PaperLang } from "@/components/driving/paper-lang";
import { SendText } from "@/components/galmee/send-text";
import { saidTime } from "@/lib/galmee/phone-messages";
import { ShareTextButton } from "@/components/galmee/share-text-button";
import { balanceShareText } from "@/lib/galmee/balance-share";
import { DOCUMENT_KINDS, EXAM_KINDS, PAY_METHODS, uuidParam } from "@/server/validation";

function Section({ id, title, children }: { id?: string; title: string; children: React.ReactNode }) {
  return (
    <section id={id} className="grid scroll-mt-20 gap-2">
      <h2 className="text-lg font-semibold">{title}</h2>
      {children}
    </section>
  );
}

export default async function StudentPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  if (!uuidParam.safeParse(id).success) notFound();
  const [t, tDocs, tMethods, tExams, tReceipt, locale, card, instructors, vehicles] = await Promise.all([
    getTranslations("student"),
    getTranslations("documents"),
    getTranslations("methods"),
    getTranslations("exams"),
    getTranslations("receipt"),
    getLocale() as Promise<Locale>,
    getStudent(id),
    listInstructors(),
    listVehicles(),
  ]);
  if (!card) notFound();
  const nextExam = [...card.exams].reverse().find((x) => x.result === "pending") ?? null;
  const [session, tReady, birthOn, reminders, fixes, tFix, readiness, allRequirements] = await Promise.all([
    getSession(),
    getTranslations("readiness"),
    getBirthDate(id),
    listStudentReminders(id),
    getCorrections(id),
    getTranslations("corrections"),
    nextExam ? readReadiness([nextExam.id]) : null,
    nextExam ? listRequirements() : [],
  ]);
  const requirements = allRequirements.filter((r) => r.active);
  const cells = nextExam ? readiness?.get(nextExam.id) : undefined;
  const canManage = session.profile.role !== "staff";
  const canRemoveDocuments = session.profile.role !== "staff";
  const { student: s, lessons, installments, payments, exams, documents, scans } = card;
  const tPlan = await getTranslations("replan");
  const today = addisDay();
  const money = (n: number) => formatBirr(n, locale);
  const birr = (await getTranslations("common"))("birr");
  const date = (d: string) => formatEthiopianDate(d, locale, { withEra: false });
  // What should be paid by today; before that the next part.
  const openParts = installments.filter((i) => i.amount > i.paid).sort((a, b) => a.dueOn.localeCompare(b.dueOn));
  const lateParts = openParts.filter((i) => i.dueOn <= today);
  const dueNow = (lateParts.length > 0 ? lateParts : openParts.slice(0, 1)).reduce((n, i) => n + Math.round((i.amount - i.paid) * 100), 0) / 100;
  const active = s.status === "active";
  // eslint-disable-next-line react-hooks/purity -- a server component renders once per request; attendance buttons depend on the current time
  const now = Date.now();
  // The booked lessons as a list the student can keep on the phone.
  const coming = lessons.filter((l) => l.status === "scheduled" && Date.parse(l.starts_at) > now).sort((a, b) => a.starts_at.localeCompare(b.starts_at));
  const [canMove, replans] = await Promise.all([canMoveLessons(), listReplans(s.id)]);
  const paperLang = await getPaperLocale();
  const p = await getTranslations({ locale: paperLang, namespace: "student" });
  const comingText = [p("lessonsText", { school: session.tenant.name, name: s.student_name }), ...coming.map((l) => `${formatEthiopianDate(addisDay(l.starts_at), paperLang)}, ${saidTime(addisTime(l.starts_at), paperLang)}, ${l.instructor_name}`)].join("\n");

  return (
    <div className="grid max-w-2xl gap-6">
      <header className="grid gap-2">
        <h1 className="text-[1.5625rem] leading-tight font-bold">{s.student_name}</h1>
        <p className="text-muted-foreground">
          {[s.course_name, s.student_phone, card.nationalId].filter(Boolean).join(" · ")}
        </p>
        <RoadLine done={s.lessons_attended} total={s.lessons_total} label={t("lessonsDone", { done: s.lessons_attended, total: s.lessons_total })} />
        <p className="text-sm">
          <span className="text-muted-foreground">{t("lessons")}</span>{" "}
          <span className="num font-semibold">
            {s.lessons_attended}/{s.lessons_total}
          </span>
        </p>
        <MoneySummaryCard
          label={t("balance")}
          figure={money(s.balance)}
          sub={`${t("paid")}: ${money(s.paid_total)}`}
          tone={s.balance > 0 ? "owed" : "in"}
        />
        <ShareTextButton
          lang={locale}
          text={balanceShareText({
            lang: locale,
            business: session.tenant.name,
            name: s.student_name ?? "",
            balance: s.balance ?? 0,
            entries: payments.filter((p) => !fixes.cancelled.has(p.id)).map((p) => ({ at: p.createdAt, kind: "paid" as const, amount: p.amount })),
          })}
        />
        {s.status === "completed" ? <p className="font-medium">{t("completed")}</p> : null}
        {s.status === "withdrawn" ? (
          <div className="grid gap-3 rounded-md border border-destructive p-3">
            <p className="font-semibold">{fixes.stopped ? tFix("stoppedOn", { date: date(addisDay(fixes.stopped.at)), reason: fixes.stopped.reason }) : tFix("stopped")}</p>
            {canManage ? (
              <ActionForm action={resumeStudentAction} submitLabel={tFix("resume")} variant="outline">
                <input type="hidden" name="enrollment" value={s.id} />
              </ActionForm>
            ) : null}
          </div>
        ) : null}
        <Link href={`/students/${s.id}/agreement`} prefetch={false} className="inline-flex min-h-12 w-fit items-center gap-2 text-sm font-semibold text-primary underline underline-offset-4">
          <FileText className="size-4" aria-hidden />
          {t("agreement")}
        </Link>
        {canManage && s.lessons_attended > 0 ? (
          <Link href={`/students/${s.id}/certificate`} prefetch={false} className="inline-flex min-h-12 w-fit items-center gap-2 text-sm font-semibold text-primary underline underline-offset-4">
            <FileText className="size-4" aria-hidden />
            {t("trainingLetter")}
          </Link>
        ) : null}
        {canManage ? (
          <details className="rounded-md border bg-card p-3">
            <summary className="cursor-pointer font-semibold">{t("edit")}</summary>
            <ActionForm action={updateStudentAction} submitLabel={t("editSave")} doneLabel={t("editSaved")} className="mt-3 grid gap-3">
              <input type="hidden" name="enrollment" value={s.id} />
              <div className="grid gap-2">
                <Label htmlFor="edit-name">{t("name")}</Label>
                <Input id="edit-name" name="name" defaultValue={s.student_name} required minLength={2} maxLength={120} autoComplete="off" />
              </div>
              <div className="grid gap-2">
                <Label htmlFor="edit-phone">{t("phone")}</Label>
                <Input id="edit-phone" name="phone" type="tel" inputMode="tel" defaultValue={s.student_phone ?? ""} autoComplete="off" />
              </div>
            </ActionForm>
          </details>
        ) : null}
      </header>

      <Section title={t("money")}>
        {installments.length > 0 ? (
          <ul>
            {installments.map((i) => {
              const open = i.amount - i.paid;
              const late = open > 0 && i.dueOn < today;
              return (
                <li key={i.id} className="flex items-baseline justify-between gap-3 border-b py-2 text-sm">
                  <span>{t("installment", { n: i.seq, date: date(i.dueOn) })}</span>
                  <span className={cn("num shrink-0", late && "font-semibold text-destructive")}>
                    {open <= 0 ? t("installmentPaid") : t(late ? "installmentLate" : "installmentOpen", { amount: money(open) })}
                  </span>
                </li>
              );
            })}
          </ul>
        ) : null}
        {replans && replans.length > 0 ? (
          <ul className="grid gap-1 text-sm text-muted-foreground">
            {replans.map((r) => (
              <li key={r.id}>{[tPlan("agreed", { date: date(addisDay(r.at)), count: r.parts }), r.discount > 0 ? tPlan("less", { amount: money(r.discount) }) : null, r.reason, r.by].filter(Boolean).join(" · ")}</li>
            ))}
          </ul>
        ) : null}
        {s.balance > 0 ? (
          <PayForm enrollment={s.id} submitLabel={t("recordPayment")} className="grid gap-3 rounded-md border bg-card p-3">
            <PayFields due={dueNow} balance={s.balance} methods={PAY_METHODS.map((m) => ({ value: m, label: tMethods(m) }))} birr={birr} />
          </PayForm>
        ) : null}
        {replans && canManage && s.balance > 0 && s.status !== "withdrawn" ? (
          <details className="rounded-md border bg-card p-3">
            <summary className="cursor-pointer font-semibold">{tPlan("open")}</summary>
            <ReplanForm key={`${s.balance}-${replans.length}`} enrollment={s.id} balance={s.balance} today={today} open={openParts.map((i) => ({ day: i.dueOn, amount: Math.round((i.amount - i.paid) * 100) / 100 }))} />
          </details>
        ) : null}
        {payments.length > 0 ? (
          <ul>
            {payments.map((p) => (
              <li key={p.id} className={cn("border-b text-sm", fixes.cancelled.has(p.id) && "text-muted-foreground")}>
                <Link
                  href={`/students/${s.id}/payments/${p.id}`}
                  className="flex min-h-12 items-center justify-between gap-3 py-2 hover:bg-accent/40"
                >
                  <span className="text-muted-foreground">
                    {date(addisDay(p.createdAt))} · {tMethods(p.method)}
                    {fixes.cancelled.has(p.id) ? <span className="font-semibold text-destructive"> · {tFix("cancelled")}</span> : null}
                  </span>
                  <span className="flex items-center gap-2">
                    <span className={cn("num font-medium", fixes.cancelled.has(p.id) && "line-through")}>{money(p.amount)}</span>
                    <span className="inline-flex items-center gap-1 text-primary underline underline-offset-4">
                      <ReceiptText className="size-4" aria-hidden />
                      {tReceipt("reprint")}
                    </span>
                  </span>
                </Link>
              </li>
            ))}
          </ul>
        ) : (
          <p className="text-sm text-muted-foreground">{t("noPayments")}</p>
        )}
      </Section>

      <Section title={t("skills")}>
        <SkillProgress gained={card.skills.map((k) => k.skill)} />
      </Section>

      <Section title={t("lessons")}>
        {active ? (
          instructors.some((i) => i.active) ? (
            <ActionForm action={bookLessonAction} submitLabel={t("bookLesson")} doneLabel={t("lessonBooked")} className="grid gap-3 rounded-md border bg-card p-3">
              <input type="hidden" name="enrollment" value={s.id} />
              <BookingFields
                booked={lessons.length}
                firstDay={addDays(today, 1)}
                minutes={card.lessonMinutes}
                instructors={instructors.filter((i) => i.active).map((i) => ({ value: i.id, label: i.name }))}
                vehicles={[{ value: "", label: t("noVehicle") }, ...vehicles.filter((v) => v.active).map((v) => ({ value: v.id, label: [v.plate, v.label].filter(Boolean).join(" ") }))]}
              />
              <div className="grid gap-2">
                <Label htmlFor="count">{t("seriesCount")}</Label>
                <Input id="count" name="count" type="number" inputMode="numeric" min={1} max={MAX_SERIES} defaultValue={1} required className="num" />
              </div>
              <SelectField name="repeat" label={t("seriesRepeat")} options={REPEATS.map((r) => ({ value: r, label: t(`repeats.${r}`) }))} />
            </ActionForm>
          ) : (
            <p className="text-sm text-muted-foreground">{t("noInstructors")}</p>
          )
        ) : null}
        {fixes.extras.length ? (
          <ul className="grid gap-1 text-sm">
            {fixes.extras.map((x) => (
              <li key={x.id} className="num">{tFix("extraLine", { count: x.lessons, amount: money(x.amount), date: date(addisDay(x.at)) })}</li>
            ))}
          </ul>
        ) : null}
        {active && canManage ? (
          <details className="rounded-md border bg-card p-3" open={s.lessons_attended + s.lessons_booked >= s.lessons_total}>
            <summary className="cursor-pointer font-semibold">{tFix("extraOpen")}</summary>
            <ActionForm key={fixes.extras.length} action={addLessonsAction} submitLabel={tFix("extraSave")} className="mt-3 grid gap-3">
              <input type="hidden" name="enrollment" value={s.id} />
              <div className="grid gap-2">
                <Label htmlFor="extra-lessons">{tFix("extraCount")}</Label>
                <Input id="extra-lessons" name="lessons" type="number" inputMode="numeric" min={1} max={100} defaultValue={5} required className="num" />
              </div>
              <div className="grid gap-2">
                <Label htmlFor="extra-amount">{tFix("extraPrice")}</Label>
                <BirrInput id="extra-amount" name="amount" unitLabel={birr} />
              </div>
              <DateField name="due" label={tFix("extraDue")} defaultValue={today} />
            </ActionForm>
          </details>
        ) : null}
        {coming.length > 0 ? (
          <details className="rounded-md border bg-card px-3">
            <summary className="flex min-h-12 cursor-pointer items-center font-semibold">{t("sendLessons", { count: coming.length })}</summary>
            <p className="border-t pt-3 text-sm break-words whitespace-pre-line text-muted-foreground">{comingText}</p>
            <PaperLang lang={paperLang} />
            <SendText phone={s.student_phone} text={comingText} lang={locale} />
          </details>
        ) : null}
        {lessons.length === 0 ? (
          <p className="text-sm text-muted-foreground">{t("noLessons")}</p>
        ) : (
          <ul>
            {lessons.map((l) => (
              <LessonRow canMove={canMove} canManage={canManage} key={l.id} lesson={l} showDate now={now} />
            ))}
          </ul>
        )}
      </Section>

      <Section id="exams" title={t("exams")}>
        {exams.length === 0 ? <p className="text-sm text-muted-foreground">{t("noExams")}</p> : null}
        <ul>
          {exams.map((x) => (
            <li key={x.id} className="grid gap-2 border-b py-3">
              <div className="flex items-baseline justify-between gap-3">
                <span className="font-medium">
                  {tExams(`kinds.${x.kind}`)}: <span className="text-exam">{date(x.examOn)}</span>
                </span>
                <span className="shrink-0 text-sm">{tExams(`results.${x.result}`)}</span>
              </div>
              {x.place ? <p className="text-sm text-muted-foreground">{x.place}</p> : null}
              {x.result === "pending" ? (
                <div className="flex gap-2">
                  {(["passed", "failed"] as const).map((result) => (
                    <ActionForm key={result} action={examResultAction} submitLabel={tExams(`mark.${result}`)} size="sm" variant="outline" className="contents">
                      <input type="hidden" name="exam" value={x.id} />
                      <input type="hidden" name="enrollment" value={s.id} />
                      <input type="hidden" name="result" value={result} />
                    </ActionForm>
                  ))}
                </div>
              ) : null}
              {x.result === "pending" ? (
                <details>
                  <summary className="cursor-pointer py-1 text-sm font-semibold text-primary">{tFix("examOpen")}</summary>
                  <div className="mt-2 grid gap-4 rounded-md border bg-card p-3">
                    <ActionForm key={`${x.examOn}${x.place ?? ""}`} action={moveExamAction} submitLabel={tFix("examMove")} className="grid gap-3">
                      <input type="hidden" name="enrollment" value={s.id} />
                      <input type="hidden" name="exam" value={x.id} />
                      <DateField name="examOn" label={t("examDate")} defaultValue={x.examOn} />
                      <div className="grid gap-2">
                        <Label htmlFor={`place-${x.id}`}>{t("examPlace")}</Label>
                        <Input id={`place-${x.id}`} name="place" maxLength={120} defaultValue={x.place ?? ""} autoComplete="off" />
                      </div>
                    </ActionForm>
                    <ActionForm action={cancelExamAction} submitLabel={tFix("examCancel")} variant="destructive">
                      <input type="hidden" name="enrollment" value={s.id} />
                      <input type="hidden" name="exam" value={x.id} />
                    </ActionForm>
                  </div>
                </details>
              ) : null}
            </li>
          ))}
        </ul>
        {nextExam && requirements.length > 0 ? (
          <div className="grid gap-3 rounded-md border bg-card p-3">
            <div className="flex items-start justify-between gap-3">
              <h3 className="font-semibold">{tReady("forExam", { exam: tExams(`kinds.${nextExam.kind}`), date: date(nextExam.examOn) })}</h3>
              <ReadinessBadge missing={missingCount(cells, requirements)} />
            </div>
            <ReadinessChips
              exam={nextExam.id}
              enrollment={s.id}
              student={s.student_name}
              items={requirements.map((r) => ({
                requirement: r.id, name: requirementName(r, locale), kind: r.kind, documentKind: r.documentKind, computedRule: r.computedRule,
                cell: cells?.[r.id] ?? { state: "missing", note: null, reason: null },
              }))}
            />
          </div>
        ) : null}
        <details className="rounded-md border bg-card p-3" open={Boolean(nextExam) && !birthOn}>
          <summary className="cursor-pointer font-semibold">
            {tReady("birthTitle")}: <span className="num">{birthOn ? formatEthiopianDate(birthOn, locale) : tReady("birthNone")}</span>
          </summary>
          <ActionForm action={birthDateAction} submitLabel={tReady("birthSave")} doneLabel={tReady("birthSaved")} className="mt-3 grid gap-3">
            <input type="hidden" name="enrollment" value={s.id} />
            <BirthDateField key={birthOn ?? "none"} name="birthOn" defaultValue={birthOn} />
          </ActionForm>
        </details>
        {active ? (
          <ActionForm action={addExamAction} submitLabel={t("addExam")} doneLabel={t("examAdded")} className="grid gap-3 rounded-md border bg-card p-3">
            <input type="hidden" name="enrollment" value={s.id} />
            <SelectField name="kind" label={t("examKind")} options={EXAM_KINDS.map((k) => ({ value: k, label: tExams(`kinds.${k}`) }))} />
            <DateField name="examOn" label={t("examDate")} defaultValue={addDays(today, 14)} />
            <div className="grid gap-2">
              <Label htmlFor="place">{t("examPlace")}</Label>
              <Input id="place" name="place" maxLength={120} autoComplete="off" />
            </div>
          </ActionForm>
        ) : null}
      </Section>

      {reminders.length > 0 ? (
        <Section title={t("reminders")}>
          <ul>
            {reminders.map((r) => (
              <li key={r.id} className="flex items-start gap-2 border-b py-2 text-sm">
                <MessageSquareText className="mt-0.5 size-4 shrink-0 text-muted-foreground" aria-hidden />
                <span>{t("reminderLine", { what: t(`reminderKinds.${r.kind}`), day: date(r.forDay), at: date(addisDay(r.at)) })}</span>
              </li>
            ))}
          </ul>
        </Section>
      ) : null}

      {card.customerId ? <CustomerTelegramCard customerId={card.customerId} phone={s.student_phone} /> : null}

      <Section title={t("documents")}>
        <p className="text-sm text-muted-foreground">{t("scanHint")}</p>
        <ul>
          {DOCUMENT_KINDS.map((kind) => {
            const has = documents.includes(kind);
            const scan = scans[kind];
            const paper = tDocs(kind);
            return (
              <li key={kind} className="grid gap-1 border-b py-2">
                <div className="flex items-center justify-between gap-3">
                  <span className="inline-flex items-center gap-2">
                    {has ? <CheckCircle2 aria-hidden className="size-5" /> : <Circle aria-hidden className="size-5 text-muted-foreground" />}
                    {paper}
                    <span className="sr-only">{has ? t("docReceived") : t("docMissing")}</span>
                  </span>
                  {has && !canRemoveDocuments ? null : (
                    <ActionForm action={documentAction} submitLabel={has ? t("docRemove") : t("docMark")} size="sm" variant="outline" className="contents">
                      <input type="hidden" name="enrollment" value={s.id} />
                      <input type="hidden" name="kind" value={kind} />
                      <input type="hidden" name="received" value={has ? "false" : "true"} />
                    </ActionForm>
                  )}
                </div>
                <div className="flex flex-wrap items-start justify-between gap-2">
                  {scan ? <ScanView path={scan} paper={paper} student={s.student_name} /> : <span className="text-sm text-muted-foreground">{t("scanNone")}</span>}
                  <ScanUpload tenant={session.tenant.id} enrollment={s.id} kind={kind} paper={paper} hasScan={Boolean(scan)} />
                </div>
              </li>
            );
          })}
        </ul>
      </Section>

      {active && canManage ? (
        <details className="rounded-md border bg-card p-3">
          <summary className="cursor-pointer font-semibold">{tFix("stopOpen")}</summary>
          <p className="my-3 text-sm">{tFix("stopExplain")}</p>
          <ReasonForm action={stopStudentAction} reasons={STOP_REASONS.filter((r) => r !== "other").map((r) => tFix(`stopReasons.${r}`))} submitLabel={tFix("stopYes")}>
            <input type="hidden" name="enrollment" value={s.id} />
            {s.balance > 0 ? (
              <SelectField
                name="balance"
                label={tFix("stopBalance", { amount: money(s.balance) })}
                defaultValue="keep"
                options={[{ value: "keep", label: tFix("balanceKeep") }, { value: "close", label: tFix("balanceClose") }]}
              />
            ) : null}
          </ReasonForm>
        </details>
      ) : null}
    </div>
  );
}
