import "server-only";
import { createClient } from "@/lib/supabase/server";
import { getSession } from "./session";

export type InstructorLinksDTO = {
  /** False while the instructor login link is not in the database: the controls stay hidden. */
  enabled: boolean;
  /** instructor id -> linked user id */
  links: Map<string, string>;
  /** The instructor the signed-in user is, if linked. */
  mine: string | null;
};

const OFF: InstructorLinksDTO = { enabled: false, links: new Map(), mine: null };

export async function getInstructorLinks(): Promise<InstructorLinksDTO> {
  const { userId } = await getSession();
  const supabase = await createClient();
  const { data, error } = await supabase.from("dr_instructors").select("id, user_id").not("user_id", "is", null);
  if (error) return OFF;
  const links = new Map(data.filter((r) => r.user_id).map((r) => [r.id, r.user_id as string]));
  const mine = [...links].find(([, u]) => u === userId)?.[0] ?? null;
  return { enabled: true, links, mine };
}

export type MemberChoice = { userId: string; name: string };

/** Active members of the school, to pick an instructor's login (owner/manager screen). */
export async function listMemberChoices(): Promise<MemberChoice[]> {
  const supabase = await createClient();
  const { data, error } = await supabase.from("profiles").select("user_id, full_name").eq("active", true).order("full_name").limit(200);
  if (error) return [];
  return data.map((p) => ({ userId: p.user_id, name: p.full_name }));
}

export type LinkResult = { ok: true } | { ok: false; code: "not_allowed" | "taken" | "not_member" | "generic" };

/** Owners and managers link an instructor to a login (or clear it). The database checks the login is a member. */
export async function linkInstructor(instructorId: string, userId: string | null): Promise<LinkResult> {
  const { profile } = await getSession();
  if (profile.role !== "owner" && profile.role !== "manager") return { ok: false, code: "not_allowed" };
  const supabase = await createClient();
  const { data, error } = await supabase.from("dr_instructors").update({ user_id: userId }).eq("id", instructorId).select("id");
  if (error) {
    if (error.code === "23505") return { ok: false, code: "taken" };
    if (error.message.includes("user_not_in_business") || error.code === "23503") return { ok: false, code: "not_member" };
    return { ok: false, code: "generic" };
  }
  return data.length ? { ok: true } : { ok: false, code: "not_allowed" };
}
