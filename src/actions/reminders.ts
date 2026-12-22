"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import type { ActionState } from "@/actions/driving";
import { queueReminders, REMINDER_KINDS, saveReminderSettings, type ReminderSettings } from "@/server/dal/reminders";
import { getSession, getUserId } from "@/server/dal/session";

/** The role is checked here for a clear answer and again by the database. */
async function managerSession() {
  if (!(await getUserId())) redirect("/login");
  const session = await getSession();
  return session.profile.role === "staff" ? null : session;
}

export async function saveRemindersAction(_prev: ActionState, formData: FormData): Promise<ActionState> {
  const session = await managerSession();
  if (!session) return { error: "not_allowed" };
  const settings = Object.fromEntries(REMINDER_KINDS.map((k) => [k, formData.get(k) === "on"])) as ReminderSettings;
  const result = await saveReminderSettings(session.tenant.id, settings);
  if (!result.ok) return { error: result.error };
  revalidatePath("/settings/reminders");
  return { done: true };
}

/** `sent`: how many students a message was prepared for. */
export type QueueState = { error?: string; sent?: number } | undefined;

export async function queueRemindersAction(): Promise<QueueState> {
  if (!(await managerSession())) return { error: "not_allowed" };
  const result = await queueReminders();
  if (!result.ok) return { error: result.error };
  revalidatePath("/students/[id]", "page");
  return { sent: result.count };
}
