"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import type { ActionState } from "@/actions/driving";
import { addisInstant } from "@/lib/addis-time";
import { getLesson, moveLesson } from "@/server/dal/lesson-moves";
import { getUserId } from "@/server/dal/session";
import { coverSchema, formToObject, moveLessonSchema } from "@/server/validation";

/** Another day, time, instructor or car for one lesson. */
export async function moveLessonAction(_prev: ActionState, formData: FormData): Promise<ActionState> {
  if (!(await getUserId())) redirect("/login");
  const parsed = moveLessonSchema.safeParse(formToObject(formData, ["lesson", "date", "time", "instructor", "vehicle"]));
  if (!parsed.success) return { error: "form" };
  const { lesson, date, time, instructor, vehicle } = parsed.data;
  const result = await moveLesson({ lesson, startsAt: addisInstant(date, time), instructor, vehicle: vehicle ?? null });
  if (!result.ok) return { error: result.error };
  revalidatePath("/", "layout");
  redirect(`/schedule?day=${date}`);
}

export type CoverAnswer = { moved: string[]; refused: { lesson: string; error: string }[] };

/** The lessons of somebody who is not coming, each to another instructor at the same time with the same car. What is refused is named. */
export async function coverAction(input: unknown): Promise<CoverAnswer> {
  if (!(await getUserId())) redirect("/login");
  const parsed = coverSchema.safeParse(input);
  if (!parsed.success) throw new Error("cover_input");
  const answer: CoverAnswer = { moved: [], refused: [] };
  for (const { lesson, instructor } of parsed.data) {
    const now = await getLesson(lesson);
    const result = now ? await moveLesson({ lesson, startsAt: now.starts_at, instructor, vehicle: now.vehicle_id }) : ({ ok: false, error: "lesson_not_found" } as const);
    if (result.ok) answer.moved.push(lesson);
    else answer.refused.push({ lesson, error: result.error });
  }
  revalidatePath("/", "layout");
  return answer;
}
