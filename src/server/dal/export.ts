import "server-only";
import { createClient } from "@/lib/supabase/server";
import { listCancellations } from "./corrections";
import { getSession } from "./session";

/** Rows read per request (the API returns at most 1000) and the most read from one table. */
const PAGE = 1000;
export const EXPORT_ROW_CAP = 50_000;

type Table =
  | "profiles"
  | "customers"
  | "dr_courses"
  | "dr_instructors"
  | "dr_vehicles"
  | "dr_enrollments"
  | "dr_payments"
  | "dr_installments"
  | "dr_lessons"
  | "dr_lesson_skills"
  | "dr_exams"
  | "dr_documents"
  | "dr_exam_requirements"
  | "dr_exam_checks";

type Query = {
  order(column: string): Query;
  range(from: number, to: number): PromiseLike<{ data: unknown[] | null; error: { message: string } | null }>;
};

export type ExportTable = { rows: Record<string, unknown>[]; truncated: boolean };

export type TenantExportDTO = {
  tenantName: string;
  staff: ExportTable;
  customers: ExportTable;
  courses: ExportTable;
  instructors: ExportTable;
  vehicles: ExportTable;
  enrollments: ExportTable;
  payments: ExportTable;
  installments: ExportTable;
  lessons: ExportTable;
  skills: ExportTable;
  exams: ExportTable;
  documents: ExportTable;
  requirements: ExportTable;
  examChecks: ExportTable;
};

export type ExportResult = { ok: true; data: TenantExportDTO } | { ok: false; code: "forbidden" | "generic" };

/**
 * Everything this driving school has in Galmee, for the owner to keep or take elsewhere.
 * Row-level security limits every read to the caller's own school; the owner check is
 * here because the file holds every student's phone, ID number and payments.
 */
export async function exportTenantData(): Promise<ExportResult> {
  const session = await getSession();
  if (session.profile.role !== "owner") return { ok: false, code: "forbidden" };
  // Read-only, column lists fixed in this file; a loose builder type covers every table alike.
  const db = (await createClient()) as unknown as { from(table: Table): { select(columns: string): Query } };

  async function readAll(table: Table, columns: string, order: string): Promise<ExportTable> {
    // A unique last sort key keeps pages from repeating or skipping rows.
    const keys = order === "id" || !columns.split(", ").includes("id") ? [order] : [order, "id"];
    const sorted = (q: Query) => keys.reduce((acc, k) => acc.order(k), q);
    const rows: Record<string, unknown>[] = [];
    for (let from = 0; from < EXPORT_ROW_CAP; from += PAGE) {
      const to = Math.min(from + PAGE, EXPORT_ROW_CAP) - 1;
      const { data, error } = await sorted(db.from(table).select(columns)).range(from, to);
      if (error) throw new Error(`export_${table}`);
      const page = (data ?? []) as unknown as Record<string, unknown>[];
      rows.push(...page);
      if (page.length < to - from + 1) return { rows, truncated: false };
    }
    // Exactly at the cap: one more read tells whether anything was left out.
    const { data, error } = await sorted(db.from(table).select(order)).range(EXPORT_ROW_CAP, EXPORT_ROW_CAP);
    if (error) throw new Error(`export_${table}`);
    return { rows, truncated: (data ?? []).length > 0 };
  }

  try {
    const [staff, customers, courses, instructors, vehicles, enrollments, payments, installments, lessons, skills, exams, documents, requirements, examChecks] =
      await Promise.all([
        readAll("profiles", "user_id, full_name", "user_id"),
        readAll("customers", "id, name, phone", "id"),
        readAll("dr_courses", "id, name, licence_class, lessons_total, lesson_minutes, fee, active, created_at", "created_at"),
        readAll("dr_instructors", "id, name, phone, active, created_at", "created_at"),
        readAll("dr_vehicles", "id, plate, label, active, created_at", "created_at"),
        readAll(
          "dr_enrollments",
          "id, customer_id, course_id, national_id, birth_on, start_on, fee, lessons_total, paid_total, balance, status, created_by, created_at",
          "created_at",
        ),
        readAll("dr_payments", "id, enrollment_id, amount, method, reference, created_by, created_at, client_ref", "created_at"),
        readAll("dr_installments", "id, enrollment_id, seq, due_on, amount, paid", "due_on"),
        readAll("dr_lessons", "id, enrollment_id, instructor_id, vehicle_id, starts_at, ends_at, status, marked_at, created_at", "starts_at"),
        readAll("dr_lesson_skills", "id, lesson_id, enrollment_id, skill, created_at", "created_at"),
        readAll("dr_exams", "id, enrollment_id, kind, exam_on, place, result, created_at", "exam_on"),
        readAll("dr_documents", "id, enrollment_id, kind, received_at, received_by", "received_at"),
        readAll("dr_exam_requirements", "id, name, name_am, name_om, kind, document_kind, computed_rule, sort, active, created_at", "sort"),
        readAll("dr_exam_checks", "id, exam_id, requirement_id, state, note, checked_by, updated_at", "updated_at"),
      ]);
    // The reason a payment was cancelled is written beside it.
    const cancelled = new Map((await listCancellations("2000-01-01T00:00:00Z", new Date(Date.now() + 86_400_000).toISOString())).rows.map((c) => [c.paymentId, c]));
    for (const p of payments.rows) {
      const c = cancelled.get(String(p.id));
      if (c) Object.assign(p, { cancelled_at: c.at, cancel_reason: c.reason });
    }
    return {
      ok: true,
      data: { tenantName: session.tenant.name, staff, customers, courses, instructors, vehicles, enrollments, payments, installments, lessons, skills, exams, documents, requirements, examChecks },
    };
  } catch {
    return { ok: false, code: "generic" };
  }
}
