import Link from "next/link";
import { redirect } from "next/navigation";
import { getLocale, getTranslations } from "next-intl/server";
import { addCourseAction, addInstructorAction, addVehicleAction, editCourseAction, editInstructorAction, editVehicleAction, toggleCourseAction, toggleInstructorAction, toggleVehicleAction, type ActionState } from "@/actions/driving";
import { ActionForm } from "@/components/driving/action-form";
import { BirrInput } from "@/components/galmee/birr-input";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import type { Locale } from "@/i18n/config";
import { formatBirr } from "@/lib/money";
import { listCourses, listInstructors, listVehicles } from "@/server/dal/driving";
import { InstructorLogin } from "@/components/driving/instructor-login";
import { getInstructorLinks, listMemberChoices } from "@/server/dal/instructor-accounts";
import { getSession } from "@/server/dal/session";

function Field({ name, id = name, label, type, inputMode, required, defaultValue }: { name: string; id?: string; label: string; type?: string; inputMode?: "decimal" | "numeric" | "tel"; required?: boolean; defaultValue?: string }) {
  return (
    <div className="grid gap-2">
      <Label htmlFor={id}>{label}</Label>
      <Input id={id} name={name} type={type} inputMode={inputMode} required={required} defaultValue={defaultValue} autoComplete="off" />
    </div>
  );
}

/** One line of a list, with its form to put it right: whatever is added here can also be typed wrong. */
function Row({ id, active, title, detail, extra, action, labels, edit }: {
  id: string; active: boolean; title: string; detail?: string; extra?: React.ReactNode;
  action: (prev: ActionState, formData: FormData) => Promise<ActionState>;
  labels: { on: string; off: string; inactive: string; change: string; save: string; saved: string };
  edit: { action: (prev: ActionState, formData: FormData) => Promise<ActionState>; fields: React.ReactNode; hint?: string; key: string };
}) {
  return (
    <li className="grid border-b py-2">
      <div className="flex items-center justify-between gap-3">
        <span className="min-w-0">
          <span className="font-medium">{title}</span>
          {detail ? <span className="block text-sm text-muted-foreground">{detail}</span> : null}
          {!active ? <span className="block text-sm text-muted-foreground">{labels.inactive}</span> : null}
          {extra ? <span className="mt-1 block">{extra}</span> : null}
        </span>
        <ActionForm action={action} submitLabel={active ? labels.off : labels.on} size="sm" variant="outline" className="contents">
          <input type="hidden" name="id" value={id} />
          <input type="hidden" name="active" value={active ? "false" : "true"} />
        </ActionForm>
      </div>
      <details>
        <summary className="flex min-h-11 w-fit cursor-pointer items-center text-sm font-semibold underline underline-offset-4">
          {labels.change}
          <span className="sr-only"> ({title})</span>
        </summary>
        <ActionForm key={edit.key} action={edit.action} submitLabel={labels.save} doneLabel={labels.saved} variant="outline" className="grid gap-3 py-2">
          <input type="hidden" name="id" value={id} />
          {edit.fields}
          {edit.hint ? <p className="text-sm text-muted-foreground">{edit.hint}</p> : null}
        </ActionForm>
      </details>
    </li>
  );
}

export default async function SettingsPage() {
  const { profile } = await getSession();
  if (profile.role === "staff") redirect("/");
  const [t, locale, courses, instructors, vehicles, links, members] = await Promise.all([
    getTranslations("settings"),
    getLocale() as Promise<Locale>,
    listCourses(),
    listInstructors(),
    listVehicles(),
    getInstructorLinks(),
    listMemberChoices(),
  ]);
  const tTelegram = await getTranslations("telegram");
  const birr = (await getTranslations("common"))("birr");
  const labels = { on: t("activate"), off: t("deactivate"), inactive: t("inactive"), change: t("change"), save: t("saveChange"), saved: t("changed") };
  return (
    <div className="grid max-w-2xl gap-8">
      <h1 className="text-[1.5625rem] leading-tight font-bold">{t("title")}</h1>
      <Link href="/staff" className="inline-flex min-h-11 w-fit items-center rounded-md border bg-card px-4 text-sm font-semibold hover:bg-muted">
        {t("staffLink")}
      </Link>
      <Link href="/telegram" prefetch={false} className="-mt-5 inline-flex min-h-11 w-fit items-center rounded-md border bg-card px-4 text-sm font-semibold hover:bg-muted">
        {tTelegram("link")}
      </Link>
      <Link href="/settings/exam-list" className="-mt-5 inline-flex min-h-11 w-fit items-center rounded-md border bg-card px-4 text-sm font-semibold hover:bg-muted">
        {t("examListLink")}
      </Link>
      <Link href="/settings/reminders" className="-mt-5 inline-flex min-h-11 w-fit items-center rounded-md border bg-card px-4 text-sm font-semibold hover:bg-muted">
        {t("remindersLink")}
      </Link>

      <section className="grid gap-3">
        <h2 className="text-lg font-semibold">{t("courses")}</h2>
        {courses.length === 0 ? <p className="text-muted-foreground">{t("noCourses")}</p> : null}
        <ul>
          {courses.map((c) => (
            <Row key={c.id} id={c.id} active={c.active} title={c.name} detail={t("courseDetail", { lessons: c.lessons_total, minutes: c.lesson_minutes, fee: formatBirr(c.fee, locale) })} action={toggleCourseAction} labels={labels}
              edit={{
                action: editCourseAction,
                key: [c.name, c.licence_class, c.lessons_total, c.lesson_minutes, c.fee].join("|"),
                hint: t("courseChangeHint"),
                fields: (
                  <>
                    <Field id={`name-${c.id}`} name="name" label={t("courseName")} required defaultValue={c.name} />
                    <Field id={`class-${c.id}`} name="licenceClass" label={t("licenceClass")} defaultValue={c.licence_class ?? ""} />
                    <Field id={`lessons-${c.id}`} name="lessonsTotal" label={t("lessonsTotal")} type="number" inputMode="numeric" required defaultValue={String(c.lessons_total)} />
                    <Field id={`minutes-${c.id}`} name="lessonMinutes" label={t("lessonMinutes")} type="number" inputMode="numeric" required defaultValue={String(c.lesson_minutes)} />
                    <div className="grid gap-2">
                      <Label htmlFor={`fee-${c.id}`}>{t("fee")}</Label>
                      <BirrInput id={`fee-${c.id}`} name="fee" required unitLabel={birr} defaultValue={c.fee} />
                    </div>
                  </>
                ),
              }} />
          ))}
        </ul>
        <ActionForm clearOnDone action={addCourseAction} submitLabel={t("addCourse")} doneLabel={t("added")} className="grid gap-3 rounded-md border bg-card p-3">
          <Field name="name" label={t("courseName")} required />
          <Field name="licenceClass" label={t("licenceClass")} />
          <Field name="lessonsTotal" label={t("lessonsTotal")} type="number" inputMode="numeric" required defaultValue="25" />
          <Field name="lessonMinutes" label={t("lessonMinutes")} type="number" inputMode="numeric" required defaultValue="60" />
          <div className="grid gap-2">
            <Label htmlFor="fee">{t("fee")}</Label>
            <BirrInput id="fee" name="fee" required unitLabel={birr} />
          </div>
        </ActionForm>
      </section>

      <section className="grid gap-3">
        <h2 className="text-lg font-semibold">{t("instructors")}</h2>
        {instructors.length === 0 ? <p className="text-muted-foreground">{t("noInstructors")}</p> : null}
        <ul>
          {instructors.map((i) => (
            <Row
              key={i.id}
              id={i.id}
              active={i.active}
              title={i.name}
              detail={i.phone ?? undefined}
              extra={links.enabled && i.active ? <InstructorLogin instructorId={i.id} instructorName={i.name} userId={links.links.get(i.id) ?? null} members={members} /> : undefined}
              action={toggleInstructorAction}
              labels={labels}
              edit={{
                action: editInstructorAction,
                key: `${i.name}|${i.phone}`,
                fields: (
                  <>
                    <Field id={`name-${i.id}`} name="name" label={t("instructorName")} required defaultValue={i.name} />
                    <Field id={`phone-${i.id}`} name="phone" label={t("phone")} type="tel" inputMode="tel" defaultValue={i.phone ?? ""} />
                  </>
                ),
              }}
            />
          ))}
        </ul>
        <ActionForm clearOnDone action={addInstructorAction} submitLabel={t("addInstructor")} doneLabel={t("added")} className="grid gap-3 rounded-md border bg-card p-3">
          <Field name="name" label={t("instructorName")} required />
          <Field name="phone" label={t("phone")} type="tel" inputMode="tel" />
        </ActionForm>
      </section>

      <section className="grid gap-3">
        <h2 className="text-lg font-semibold">{t("vehicles")}</h2>
        {vehicles.length === 0 ? <p className="text-muted-foreground">{t("noVehicles")}</p> : null}
        <ul>
          {vehicles.map((v) => (
            <Row key={v.id} id={v.id} active={v.active} title={v.plate} detail={v.label ?? undefined} action={toggleVehicleAction} labels={labels}
              edit={{
                action: editVehicleAction,
                key: `${v.plate}|${v.label}`,
                fields: (
                  <>
                    <Field id={`plate-${v.id}`} name="plate" label={t("plate")} required defaultValue={v.plate} />
                    <Field id={`label-${v.id}`} name="label" label={t("vehicleLabel")} defaultValue={v.label ?? ""} />
                  </>
                ),
              }}
            />
          ))}
        </ul>
        <ActionForm clearOnDone action={addVehicleAction} submitLabel={t("addVehicle")} doneLabel={t("added")} className="grid gap-3 rounded-md border bg-card p-3">
          <Field name="plate" label={t("plate")} required />
          <Field name="label" label={t("vehicleLabel")} />
        </ActionForm>
      </section>
    </div>
  );
}
