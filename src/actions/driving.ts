"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { getLocale, getTranslations } from "next-intl/server";
import type { Locale } from "@/i18n/config";
import { formatEthiopianDate } from "@/lib/ethiopian-date";
import { seriesDays } from "@/lib/lesson-series";
import { seriesRef } from "@/lib/lesson-series-ref";
import * as driving from "@/server/dal/driving";
import { setBirthDate } from "@/server/dal/exam-readiness";
import { getSession, getUserId } from "@/server/dal/session";
import { isScanPathFor } from "@/lib/document-scan";
import {
  addExamSchema,
  attachScanSchema,
  bookLessonSchema,
  courseSchema,
  documentSchema,
  enrollSchema,
  examResultSchema,
  formToObject,
  instructorSchema,
  toggleSchema,
  updateStudentSchema,
  uuidParam,
  vehicleSchema,
} from "@/server/validation";

/** `error` is a key in the `errors` message namespace. */
export type ActionState = { error?: string; /** The name an error speaks of. */ who?: string; done?: boolean; /** Said in place of the usual "done" note, one line each. */ lines?: string[] } | undefined;

// Server Actions are public endpoints: every one checks the login and validates; RLS and the RPCs re-check tenant and role.
async function requireLogin() {
  if (!(await getUserId())) redirect("/login");
}

async function requireManager() {
  const { profile } = await getSession();
  return profile.role !== "staff";
}

function refreshStudent(id: string) {
  revalidatePath("/");
  revalidatePath("/schedule");
  revalidatePath("/exams", "layout");
  revalidatePath(`/students/${id}`);
}

export async function enrollAction(_prev: ActionState, formData: FormData): Promise<ActionState> {
  await requireLogin();
  const parsed = enrollSchema.safeParse({
    ...formToObject(formData, ["name", "phone", "nationalId", "course", "start", "down", "method", "installments", "firstDue", "birthOn", "clientRef"]),
    documents: formData.getAll("documents"),
  });
  if (!parsed.success) {
    const field = parsed.error.issues[0]?.path[0];
    return { error: field === "phone" ? "phone" : field === "birthOn" ? "bad_date" : "form" };
  }
  if (parsed.data.birthOn && parsed.data.birthOn >= parsed.data.start) return { error: "bad_date" };
  const result = await driving.enroll(parsed.data);
  if (!result.ok) return { error: result.error, who: "who" in result ? result.who : undefined };
  // The student is registered by now; if only the birth date fails, it can still be filled in on the card.
  if (parsed.data.birthOn) await setBirthDate(result.data, parsed.data.birthOn);
  revalidatePath("/");
  redirect(`/students/${result.data}`);
}

export async function updateStudentAction(_prev: ActionState, formData: FormData): Promise<ActionState> {
  await requireLogin();
  if (!(await requireManager())) return { error: "not_allowed" };
  const parsed = updateStudentSchema.safeParse(formToObject(formData, ["enrollment", "name", "phone"]));
  if (!parsed.success) return { error: parsed.error.issues[0]?.path[0] === "phone" ? "phone" : "form" };
  const result = await driving.updateStudent(parsed.data.enrollment, parsed.data);
  if (!result.ok) return { error: result.error };
  refreshStudent(parsed.data.enrollment);
  return { done: true };
}

/**
 * Books one lesson, or a series at the same time of day. A day that cannot be booked (instructor, car or student busy)
 * is left out and named in the answer; the others are booked. Sending the same form again books nothing twice.
 */
export async function bookLessonAction(_prev: ActionState, formData: FormData): Promise<ActionState> {
  await requireLogin();
  const parsed = bookLessonSchema.safeParse(formToObject(formData, ["enrollment", "instructor", "vehicle", "date", "time", "count", "repeat", "clientRef"]));
  if (!parsed.success) return { error: "form" };
  const { count, repeat, clientRef, date, ...lesson } = parsed.data;
  if (count === 1) {
    const result = await driving.bookLesson({ ...lesson, date, clientRef });
    if (!result.ok) return { error: result.error };
    refreshStudent(lesson.enrollment);
    return { done: true };
  }
  const [t, tErrors, locale] = await Promise.all([getTranslations("student"), getTranslations("errors"), getLocale() as Promise<Locale>]);
  const refused: string[] = [];
  let booked = 0;
  let last: string | undefined;
  for (const [i, day] of seriesDays(date, repeat, count).entries()) {
    const result = await driving.bookLesson({ ...lesson, date: day, clientRef: seriesRef(clientRef, i) });
    if (result.ok) booked++;
    else {
      last = result.error;
      // Nothing after this can succeed either: the course is used up, or the student or instructor is not available at all.
      if (!["student_busy", "instructor_busy", "vehicle_busy"].includes(result.error)) {
        refused.push(tErrors(result.error));
        break;
      }
      refused.push(`${formatEthiopianDate(day, locale, { withEra: false })}: ${tErrors(result.error)}`);
    }
  }
  if (booked === 0) return { error: last ?? "generic" };
  refreshStudent(lesson.enrollment);
  return { done: true, lines: [t("seriesBooked", { count: booked }), ...refused] };
}

export async function addExamAction(_prev: ActionState, formData: FormData): Promise<ActionState> {
  await requireLogin();
  const parsed = addExamSchema.safeParse(formToObject(formData, ["enrollment", "kind", "examOn", "place", "clientRef"]));
  if (!parsed.success) return { error: "form" };
  const result = await driving.addExam(parsed.data);
  if (!result.ok) return { error: result.error };
  refreshStudent(parsed.data.enrollment);
  return { done: true };
}

export async function examResultAction(_prev: ActionState, formData: FormData): Promise<ActionState> {
  await requireLogin();
  const parsed = examResultSchema.safeParse(formToObject(formData, ["exam", "result"]));
  if (!parsed.success) return { error: "form" };
  const result = await driving.recordExamResult(parsed.data.exam, parsed.data.result);
  if (!result.ok) return { error: result.error };
  const enrollment = formData.get("enrollment");
  if (typeof enrollment === "string") refreshStudent(enrollment);
  revalidatePath("/exams");
  return { done: true };
}

export async function documentAction(_prev: ActionState, formData: FormData): Promise<ActionState> {
  await requireLogin();
  const parsed = documentSchema.safeParse(formToObject(formData, ["enrollment", "kind", "received"]));
  if (!parsed.success) return { error: "form" };
  // Staff may mark a document received; only owners and managers may remove one.
  if (parsed.data.received !== "true" && !(await requireManager())) return { error: "not_allowed" };
  const result = await driving.setDocument(parsed.data.enrollment, parsed.data.kind, parsed.data.received === "true");
  if (!result.ok) return { error: result.error };
  refreshStudent(parsed.data.enrollment);
  return { done: true };
}

/** Links a scan the phone has just uploaded to one of the student's papers. */
export async function attachScanAction(input: { enrollment: string; kind: string; path: string }): Promise<ActionState> {
  await requireLogin();
  const parsed = attachScanSchema.safeParse(input);
  if (!parsed.success || !isScanPathFor(parsed.data.path, parsed.data.enrollment)) return { error: "bad_file" };
  const { profile } = await getSession();
  const result = await driving.attachScan(parsed.data.enrollment, parsed.data.kind, parsed.data.path, profile.role !== "staff");
  if (!result.ok) return { error: result.error };
  revalidatePath(`/students/${parsed.data.enrollment}`);
  return { done: true };
}

export async function addCourseAction(_prev: ActionState, formData: FormData): Promise<ActionState> {
  await requireLogin();
  if (!(await requireManager())) return { error: "not_allowed" };
  const parsed = courseSchema.safeParse(formToObject(formData, ["name", "licenceClass", "lessonsTotal", "lessonMinutes", "fee"]));
  if (!parsed.success) return { error: "form" };
  const result = await driving.addCourse(parsed.data);
  if (!result.ok) return { error: result.error };
  revalidatePath("/settings");
  return { done: true };
}

export async function addInstructorAction(_prev: ActionState, formData: FormData): Promise<ActionState> {
  await requireLogin();
  if (!(await requireManager())) return { error: "not_allowed" };
  const parsed = instructorSchema.safeParse(formToObject(formData, ["name", "phone"]));
  if (!parsed.success) return { error: parsed.error.issues[0]?.path[0] === "phone" ? "phone" : "form" };
  const result = await driving.addInstructor(parsed.data.name, parsed.data.phone);
  if (!result.ok) return { error: result.error };
  revalidatePath("/settings");
  return { done: true };
}

export async function addVehicleAction(_prev: ActionState, formData: FormData): Promise<ActionState> {
  await requireLogin();
  if (!(await requireManager())) return { error: "not_allowed" };
  const parsed = vehicleSchema.safeParse(formToObject(formData, ["plate", "label"]));
  if (!parsed.success) return { error: "form" };
  const result = await driving.addVehicle(parsed.data.plate, parsed.data.label);
  if (!result.ok) return { error: result.error };
  revalidatePath("/settings");
  return { done: true };
}

/** Something typed wrong when it was added, or a new price. Students who are enrolled keep the fee and lessons they signed for. */
export async function editCourseAction(_prev: ActionState, formData: FormData): Promise<ActionState> {
  await requireLogin();
  if (!(await requireManager())) return { error: "not_allowed" };
  const id = uuidParam.safeParse(formData.get("id"));
  const parsed = courseSchema.safeParse(formToObject(formData, ["name", "licenceClass", "lessonsTotal", "lessonMinutes", "fee"]));
  if (!id.success || !parsed.success) return { error: "form" };
  const result = await driving.editCourse(id.data, parsed.data);
  if (!result.ok) return { error: result.error };
  revalidatePath("/", "layout");
  return { done: true };
}

export async function editInstructorAction(_prev: ActionState, formData: FormData): Promise<ActionState> {
  await requireLogin();
  if (!(await requireManager())) return { error: "not_allowed" };
  const id = uuidParam.safeParse(formData.get("id"));
  const parsed = instructorSchema.safeParse(formToObject(formData, ["name", "phone"]));
  if (!id.success || !parsed.success) return { error: parsed.error?.issues[0]?.path[0] === "phone" ? "phone" : "form" };
  const result = await driving.editInstructor(id.data, parsed.data.name, parsed.data.phone);
  if (!result.ok) return { error: result.error };
  revalidatePath("/", "layout");
  return { done: true };
}

export async function editVehicleAction(_prev: ActionState, formData: FormData): Promise<ActionState> {
  await requireLogin();
  if (!(await requireManager())) return { error: "not_allowed" };
  const id = uuidParam.safeParse(formData.get("id"));
  const parsed = vehicleSchema.safeParse(formToObject(formData, ["plate", "label"]));
  if (!id.success || !parsed.success) return { error: "form" };
  const result = await driving.editVehicle(id.data, parsed.data.plate, parsed.data.label);
  if (!result.ok) return { error: result.error };
  revalidatePath("/", "layout");
  return { done: true };
}

async function toggle(table: "dr_courses" | "dr_instructors" | "dr_vehicles", formData: FormData): Promise<ActionState> {
  await requireLogin();
  // The table policies already refuse staff; without this check a staff tap would update nothing and still say "done".
  if (!(await requireManager())) return { error: "not_allowed" };
  const parsed = toggleSchema.safeParse(formToObject(formData, ["id", "active"]));
  if (!parsed.success) return { error: "form" };
  const result = await driving.setActive(table, parsed.data.id, parsed.data.active === "true");
  if (!result.ok) return { error: result.error };
  revalidatePath("/settings");
  return { done: true };
}

export async function toggleCourseAction(_prev: ActionState, formData: FormData) {
  return toggle("dr_courses", formData);
}
export async function toggleInstructorAction(_prev: ActionState, formData: FormData) {
  return toggle("dr_instructors", formData);
}
export async function toggleVehicleAction(_prev: ActionState, formData: FormData) {
  return toggle("dr_vehicles", formData);
}

export async function loadDemoDataAction(): Promise<ActionState> {
  await requireLogin();
  const result = await driving.loadDemoData();
  if (!result.ok) return { error: result.error };
  revalidatePath("/");
  revalidatePath("/settings");
  return { done: true };
}
