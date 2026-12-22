"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import type { ActionState } from "@/actions/driving";
import * as dal from "@/server/dal/exam-readiness";
import { getSession, getUserId } from "@/server/dal/session";
import { birthDateSchema, examCheckSchema, formToObject, moveSchema, remindSchema, requirementSchema, toggleSchema } from "@/server/validation";

// Server Actions are public endpoints: every one checks the login and validates; the RPCs re-check school and role.
async function requireLogin() {
  if (!(await getUserId())) redirect("/login");
}

async function requireManager(): Promise<ActionState> {
  await requireLogin();
  const { profile } = await getSession();
  return profile.role === "staff" ? { error: "not_allowed" } : undefined;
}

function refreshExams() {
  revalidatePath("/exams", "layout");
  revalidatePath("/students/[id]", "page");
}

/** Ticks a hand-checked item, lets one go with a reason, or clears either again. */
export async function examCheckAction(_prev: ActionState, formData: FormData): Promise<ActionState> {
  await requireLogin();
  const parsed = examCheckSchema.safeParse(formToObject(formData, ["exam", "requirement", "state", "note"]));
  if (!parsed.success) return { error: "form" };
  if (parsed.data.state === "waived" && !parsed.data.note) return { error: "note_required" };
  const result = await dal.setCheck(parsed.data);
  if (!result.ok) return { error: result.error };
  refreshExams();
  return { done: true };
}

/** `sent`: how many reminders were queued. */
export type RemindState = { error?: string; sent?: number } | undefined;

export async function remindExamAction(_prev: RemindState, formData: FormData): Promise<RemindState> {
  const denied = await requireManager();
  if (denied) return { error: denied.error };
  const parsed = remindSchema.safeParse({ exams: formData.getAll("exam") });
  if (!parsed.success) return { error: "form" };
  const result = await dal.remindStudents(parsed.data.exams);
  if (!result.ok) return { error: result.error };
  refreshExams();
  return { sent: result.data };
}

export async function birthDateAction(_prev: ActionState, formData: FormData): Promise<ActionState> {
  await requireLogin();
  const parsed = birthDateSchema.safeParse(formToObject(formData, ["enrollment", "birthOn"]));
  if (!parsed.success) return { error: "bad_date" };
  const result = await dal.setBirthDate(parsed.data.enrollment, parsed.data.birthOn ?? null);
  if (!result.ok) return { error: result.error };
  refreshExams();
  return { done: true };
}

export async function saveRequirementAction(_prev: ActionState, formData: FormData): Promise<ActionState> {
  const denied = await requireManager();
  if (denied) return denied;
  const parsed = requirementSchema.safeParse(formToObject(formData, ["id", "name", "nameAm", "nameOm", "check", "sort"]));
  if (!parsed.success) return { error: "form" };
  const { id, check, sort, ...names } = parsed.data;
  const result = await dal.saveRequirement(id ?? null, { ...names, nameAm: names.nameAm ?? null, nameOm: names.nameOm ?? null, sort, ...check });
  if (!result.ok) return { error: result.error };
  revalidatePath("/settings/exam-list");
  refreshExams();
  return { done: true };
}

export async function toggleRequirementAction(_prev: ActionState, formData: FormData): Promise<ActionState> {
  const denied = await requireManager();
  if (denied) return denied;
  const parsed = toggleSchema.safeParse(formToObject(formData, ["id", "active"]));
  if (!parsed.success) return { error: "form" };
  const result = await dal.toggleRequirement(parsed.data.id, parsed.data.active === "true");
  if (!result.ok) return { error: result.error };
  revalidatePath("/settings/exam-list");
  refreshExams();
  return { done: true };
}

export async function moveRequirementAction(_prev: ActionState, formData: FormData): Promise<ActionState> {
  const denied = await requireManager();
  if (denied) return denied;
  const parsed = moveSchema.safeParse(formToObject(formData, ["id", "step"]));
  if (!parsed.success) return { error: "form" };
  const result = await dal.moveRequirement(parsed.data.id, parsed.data.step === "up" ? -1 : 1);
  revalidatePath("/settings/exam-list");
  refreshExams();
  return result.ok ? { done: true } : { error: result.error };
}
