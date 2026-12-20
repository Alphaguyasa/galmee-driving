"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { linkInstructor, type LinkResult } from "@/server/dal/instructor-accounts";

const schema = z.object({ instructorId: z.uuid(), userId: z.uuid().nullable() });

export async function linkInstructorAction(input: unknown): Promise<LinkResult> {
  const parsed = schema.safeParse(input);
  if (!parsed.success) return { ok: false, code: "generic" };
  const r = await linkInstructor(parsed.data.instructorId, parsed.data.userId);
  if (r.ok) {
    revalidatePath("/settings");
    revalidatePath("/schedule");
  }
  return r;
}
