import { describe, expect, it } from "vitest";
import { tenantExportSheets, type TenantExportInput } from "./tenant-export";

const t = (key: string, values?: Record<string, string | number>) => (values ? `${key}(${Object.values(values).join(",")})` : key);
const table = (rows: Record<string, unknown>[], truncated = false) => ({ rows, truncated });
const empty = table([]);

const data: TenantExportInput = {
  tenantName: "Test School",
  staff: table([{ user_id: "u1", full_name: "Abel" }]),
  customers: table([{ id: "c1", name: "Lensa", phone: "0911000001" }]),
  courses: table([{ id: "k1", name: "Automobile", licence_class: "Auto", lessons_total: 20, lesson_minutes: 45, fee: "12000.00", active: true, created_at: "2026-11-01" }]),
  instructors: table([{ id: "i1", name: "Getachew", phone: null, active: true, created_at: "2026-11-01" }]),
  vehicles: table([{ id: "v1", plate: "3-A12345", label: "Vitz", active: false, created_at: "2026-11-01" }]),
  enrollments: table([{ id: "e1", customer_id: "c1", course_id: "k1", national_id: "ID-1", birth_on: "2007-12-23", start_on: "2026-11-20", fee: 12000, lessons_total: 20, paid_total: "4000", balance: 8000, status: "active", created_by: "u1", created_at: "2026-11-20T08:00:00Z" }]),
  payments: table([{ id: "p1", enrollment_id: "e1", amount: "4000.00", method: "cash", reference: null, created_by: "u1", created_at: "2026-11-20T08:01:00Z", client_ref: "r1" }], true),
  installments: empty,
  lessons: table([{ id: "l1", enrollment_id: "e1", instructor_id: "i1", vehicle_id: "v1", starts_at: "2026-11-21T06:00:00Z", ends_at: "2026-11-21T06:45:00Z", status: "attended", marked_at: null, created_at: "2026-11-20" }]),
  skills: table([{ id: "s1", lesson_id: "l1", enrollment_id: "e1", skill: "mirrors", created_at: "2026-11-21" }]),
  exams: table([{ id: "x1", enrollment_id: "e1", kind: "practical", exam_on: "2026-12-28", place: null, result: "pending" }]),
  documents: empty,
  extraLessons: table([{ id: "z1", enrollment_id: "e1", lessons: 4, amount: "1600.00", created_by: "u1", created_at: "2026-12-01" }]),
  replans: table([{ id: "y1", enrollment_id: "e1", old_parts: [{ due_on: "2026-12-01", amount: 8000 }], new_parts: [{ due_on: "2027-01-01", amount: 4000 }, { due_on: "2027-02-01", amount: 3500 }], discount: "500.00", reason: "Brother", created_by_name: "Abel", created_at: "2026-12-02" }]),
  lessonMoves: table([{ id: "m1", lesson_id: "l1", old_starts_at: "2026-11-20T06:00:00Z", new_starts_at: "2026-11-21T06:00:00Z", old_instructor_id: "i1", new_instructor_id: "i1", old_vehicle_id: null, new_vehicle_id: "v1", moved_by_name: "Abel", moved_at: "2026-11-19" }]),
  requirements: table([{ id: "q1", name: "Eye test", name_am: "የዓይን ምርመራ", name_om: null, kind: "manual", document_kind: null, computed_rule: null, sort: 40, active: true }]),
  examChecks: table([{ id: "h1", exam_id: "x1", requirement_id: "q1", state: "waived", note: "Office agreed", checked_by: "u1", updated_at: "2026-12-20" }]),
};

describe("tenantExportSheets", () => {
  const sheets = tenantExportSheets(data, t, "2026-12-09T10:00:00Z", 50000);
  const sheet = (name: string) => sheets.find((s) => s.name === name)!;

  it("starts with About, then one sheet per kind of record", () => {
    expect(sheets.map((s) => s.name)).toEqual([
      "sheet.about", "sheet.students", "sheet.payments", "sheet.installments", "sheet.lessons", "sheet.extraLessons", "sheet.replans", "sheet.lessonMoves", "sheet.skills",
      "sheet.exams", "sheet.examChecks", "sheet.requirements", "sheet.documents", "sheet.courses", "sheet.instructors", "sheet.vehicles",
    ]);
  });

  it("puts names beside ids so the file reads without the app", () => {
    expect(sheet("sheet.students").rows[1]).toEqual(["Lensa", "0911000001", "ID-1", "2007-12-23", "Automobile", "2026-11-20", 12000, 4000, 8000, 20, "active", null, null, "Abel", "2026-11-20T08:00:00Z", "e1"]);
    expect(sheet("sheet.payments").rows[1].slice(0, 3)).toEqual(["2026-11-20T08:01:00Z", "Lensa", 4000]);
    expect(sheet("sheet.lessons").rows[1].slice(2, 6)).toEqual(["Lensa", "Getachew", "3-A12345", "attended"]);
    expect(sheet("sheet.skills").rows[1].slice(0, 3)).toEqual(["Lensa", "2026-11-21T06:00:00Z", "mirrors"]);
    expect(sheet("sheet.examChecks").rows[1].slice(0, 7)).toEqual(["Lensa", "practical", "2026-12-28", "Eye test", "waived", "Office agreed", "Abel"]);
    expect(sheet("sheet.vehicles").rows[1][2]).toBe("no");
    expect(sheet("sheet.extraLessons").rows[1]).toEqual(["2026-12-01", "Lensa", 4, 1600, "Abel", "z1"]);
    expect(sheet("sheet.replans").rows[1].slice(1, 7)).toEqual(["Lensa", "2026-12-01 8000", "2027-01-01 4000; 2027-02-01 3500", 500, "Brother", "Abel"]);
    expect(sheet("sheet.lessonMoves").rows[1].slice(1, 9)).toEqual(["Lensa", "2026-11-20T06:00:00Z", "2026-11-21T06:00:00Z", "Getachew", "Getachew", null, "3-A12345", "Abel"]);
  });

  it("leaves out sheets the database does not know yet", () => {
    const names = tenantExportSheets({ ...data, replans: null, lessonMoves: null }, t, "2026-12-09T10:00:00Z", 50000).map((s) => s.name);
    expect(names).not.toContain("sheet.replans");
    expect(names).not.toContain("sheet.lessonMoves");
  });

  it("says in About which sheet stopped at the row cap", () => {
    const about = sheet("sheet.about").rows;
    expect(about[1]).toEqual(["about.business", "Test School"]);
    expect(about.find((r) => r[0] === "sheet.payments")).toEqual(["sheet.payments", 1, "about.truncated(50000)"]);
    expect(about.find((r) => r[0] === "sheet.students")?.[2]).toBeNull();
  });
});
