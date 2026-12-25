"use server";

import { revalidatePath } from "next/cache";
import { sameName } from "@/lib/same-name";
import { importPayloadSchema, rowRef, type ImportStudent } from "@/lib/student-import";
import * as driving from "@/server/dal/driving";
import { getSession } from "@/server/dal/session";

export type ImportResult =
  | { ok: true; added: number; existing: number; failed: number; /** Not registered: their phone is written for somebody of another name. */ phones: string[] }
  | { ok: false; error: "errorRole" | "errorImportInvalid" };

/**
 * Owner or manager: registers the checked rows of an imported student list, each through
 * `dr_enroll` exactly like the registration form. The amount already paid is booked as one
 * payment (method Other) today. Every row has a fixed reference, so a file imported twice
 * adds nobody twice; rows already in the app are counted, not added again.
 */
export async function importStudentsAction(rows: ImportStudent[]): Promise<ImportResult> {
  const { profile, tenant } = await getSession();
  if (profile.role === "staff") return { ok: false, error: "errorRole" };

  const parsed = importPayloadSchema.safeParse(rows);
  if (!parsed.success) return { ok: false, error: "errorImportInvalid" };
  const courses = new Map((await driving.listCourses()).filter((c) => c.active).map((c) => [c.id, c]));
  if (parsed.data.some((r) => !courses.has(r.courseId) || r.paid > courses.get(r.courseId)!.fee)) {
    return { ok: false, error: "errorImportInvalid" };
  }

  const withRefs = await Promise.all(parsed.data.map(async (row) => ({ row, ref: await rowRef(tenant.id, row) })));
  const found = await driving.existingClientRefs(withRefs.map((r) => r.ref));
  if (!found) return { ok: false, error: "errorImportInvalid" };
  const already = new Set(found);

  let added = 0;
  let failed = 0;
  const phones: string[] = [];
  // Two names with one phone in the file itself: the first is registered, the others are named, so they never race.
  const byPhone = new Map<string, string>();
  const queue = withRefs.filter(({ row, ref }) => {
    if (already.has(ref)) return false;
    if (!row.phone) return true;
    const first = byPhone.get(row.phone);
    if (first === undefined) byPhone.set(row.phone, row.fullName);
    else if (!sameName(first, row.fullName)) {
      phones.push(`${row.fullName} (${row.phone}: ${first})`);
      return false;
    }
    return true;
  });
  // Four at a time keeps a 300-row file well inside the time limit without crowding the database.
  const worker = async () => {
    for (let next = queue.shift(); next; next = queue.shift()) {
      const { row, ref } = next;
      const result = await driving.enroll({
        name: row.fullName,
        phone: row.phone,
        nationalId: row.nationalId,
        course: row.courseId,
        start: row.start,
        down: row.paid,
        method: "other",
        installments: row.installments,
        firstDue: row.firstDue,
        documents: [],
        clientRef: ref,
      });
      if (result.ok) added++;
      else if (result.error === "already_enrolled") already.add(ref);
      else if (result.error === "phone_of_other") phones.push(`${row.fullName} (${row.phone}: ${"who" in result ? result.who : ""})`);
      else failed++;
    }
  };
  await Promise.all(Array.from({ length: Math.min(4, queue.length) }, worker));
  if (added > 0) {
    revalidatePath("/");
    revalidatePath("/reports");
  }
  return { ok: true, added, existing: already.size, failed, phones };
}
