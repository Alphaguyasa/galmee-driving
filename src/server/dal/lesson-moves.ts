import "server-only";
import { drivingErrorKey } from "@/lib/driving-errors";
import { createClient } from "@/lib/supabase/server";
import type { LessonRow, Result } from "./driving";
import { getSession } from "./session";

/**
 * Moving a lesson (`dr_move_lesson`, history in `dr_lesson_moves`).
 */
type Failure = { message: string; code?: string } | null;

export async function canMoveLessons(): Promise<boolean> {
  await getSession();
  const { error } = await (await createClient()).from("dr_lesson_moves").select("id").limit(1);
  if (!error) return true;
  if (error.code === "PGRST205" || error.code === "42P01") return false;
  throw new Error("load lesson moves");
}

export async function moveLesson(i: { lesson: string; startsAt: string; instructor: string; vehicle: string | null }): Promise<Result> {
  const { error } = await (await createClient()).rpc("dr_move_lesson", { p_lesson: i.lesson, p_starts_at: i.startsAt, p_instructor: i.instructor, p_vehicle: i.vehicle ?? undefined });
  return error ? { ok: false, error: drivingErrorKey(error.message) } : { ok: true, data: undefined };
}

export async function getLesson(id: string): Promise<Omit<LessonRow, "skills"> | null> {
  await getSession();
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("dr_lesson_board")
    .select("id, enrollment_id, student_name, instructor_id, instructor_name, vehicle_id, vehicle_plate, starts_at, ends_at, status")
    .eq("id", id)
    .maybeSingle();
  if (error) throw new Error("load lesson");
  return data as Omit<LessonRow, "skills"> | null;
}
