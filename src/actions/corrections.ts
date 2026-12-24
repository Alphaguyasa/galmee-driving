"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import type { ActionState } from "@/actions/driving";
import * as corrections from "@/server/dal/corrections";
import type { Result } from "@/server/dal/driving";
import { replan } from "@/server/dal/replans";
import { getSession, getUserId } from "@/server/dal/session";
import { addLessonsSchema, cancelExamSchema, cancelPaymentSchema, formToObject, moveExamSchema, replanSchema, resumeStudentSchema, stopStudentSchema } from "@/server/validation";

// Server Actions are public endpoints: every one checks the login and validates; the RPCs check school and role again.
async function requireManager(): Promise<boolean> {
  if (!(await getUserId())) redirect("/login");
  return (await getSession()).profile.role !== "staff";
}

function answer(result: Result, enrollment: string): ActionState {
  if (!result.ok) return { error: result.error };
  revalidatePath("/");
  revalidatePath("/schedule");
  revalidatePath("/exams", "layout");
  revalidatePath("/reports/cash");
  revalidatePath(`/students/${enrollment}`, "layout");
  return { done: true };
}

export async function cancelPaymentAction(_prev: ActionState, formData: FormData): Promise<ActionState> {
  if (!(await requireManager())) return { error: "not_allowed" };
  const parsed = cancelPaymentSchema.safeParse(formToObject(formData, ["enrollment", "payment", "reason"]));
  if (!parsed.success) return { error: "reason_required" };
  return answer(await corrections.cancelPayment(parsed.data.payment, parsed.data.reason), parsed.data.enrollment);
}

/** Everyone who may add an exam date may change it. */
export async function moveExamAction(_prev: ActionState, formData: FormData): Promise<ActionState> {
  await requireManager();
  const parsed = moveExamSchema.safeParse(formToObject(formData, ["enrollment", "exam", "examOn", "place"]));
  if (!parsed.success) return { error: "form" };
  return answer(await corrections.moveExam(parsed.data.exam, parsed.data.examOn, parsed.data.place), parsed.data.enrollment);
}

export async function cancelExamAction(_prev: ActionState, formData: FormData): Promise<ActionState> {
  await requireManager();
  const parsed = cancelExamSchema.safeParse(formToObject(formData, ["enrollment", "exam"]));
  if (!parsed.success) return { error: "form" };
  return answer(await corrections.cancelExam(parsed.data.exam), parsed.data.enrollment);
}

export async function stopStudentAction(_prev: ActionState, formData: FormData): Promise<ActionState> {
  if (!(await requireManager())) return { error: "not_allowed" };
  const parsed = stopStudentSchema.safeParse(formToObject(formData, ["enrollment", "reason", "balance"]));
  if (!parsed.success) return { error: parsed.error.issues[0]?.path[0] === "reason" ? "reason_required" : "form" };
  return answer(await corrections.stopStudent(parsed.data.enrollment, parsed.data.reason, parsed.data.balance === "close"), parsed.data.enrollment);
}

export async function resumeStudentAction(_prev: ActionState, formData: FormData): Promise<ActionState> {
  if (!(await requireManager())) return { error: "not_allowed" };
  const parsed = resumeStudentSchema.safeParse(formToObject(formData, ["enrollment"]));
  if (!parsed.success) return { error: "form" };
  return answer(await corrections.resumeStudent(parsed.data.enrollment), parsed.data.enrollment);
}

/** Other days or parts for what is owed, or a lower price. */
export async function replanAction(_prev: ActionState, formData: FormData): Promise<ActionState> {
  if (!(await requireManager())) return { error: "not_allowed" };
  const parsed = replanSchema.safeParse(formToObject(formData, ["enrollment", "discount", "reason", "parts", "clientRef"]));
  if (!parsed.success) {
    const where = parsed.error.issues[0]?.path[0];
    return { error: where === "parts" ? "plan_mismatch" : where === "discount" ? "bad_amount" : where === "reason" ? "reason_required" : "form" };
  }
  return answer(await replan(parsed.data), parsed.data.enrollment);
}

export async function addLessonsAction(_prev: ActionState, formData: FormData): Promise<ActionState> {
  if (!(await requireManager())) return { error: "not_allowed" };
  const parsed = addLessonsSchema.safeParse(formToObject(formData, ["enrollment", "lessons", "amount", "due", "clientRef"]));
  if (!parsed.success) return { error: parsed.error.issues[0]?.path[0] === "amount" ? "bad_amount" : "form" };
  return answer(await corrections.addLessons(parsed.data), parsed.data.enrollment);
}
