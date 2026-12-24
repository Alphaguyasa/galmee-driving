import type { XlsxCell, XlsxSheet } from "@/lib/xlsx";

type Row = Record<string, unknown>;
type Table = { rows: Row[]; truncated: boolean };

export type TenantExportInput = {
  tenantName: string;
  staff: Table;
  customers: Table;
  courses: Table;
  instructors: Table;
  vehicles: Table;
  enrollments: Table;
  payments: Table;
  installments: Table;
  lessons: Table;
  skills: Table;
  exams: Table;
  documents: Table;
  requirements: Table;
  examChecks: Table;
  extraLessons: Table;
  lessonMoves: Table | null;
  replans: Table | null;
};

/** Translator for keys under `export` (sheet.*, col.*, about.*, yes, no). */
export type ExportT = (key: string, values?: Record<string, string | number>) => string;

const text = (v: unknown): XlsxCell => (v === null || v === undefined || v === "" ? null : String(v));
const num = (v: unknown): XlsxCell => {
  if (v === null || v === undefined || v === "") return null;
  const n = typeof v === "number" ? v : Number(v);
  return Number.isFinite(n) ? n : null;
};
const money = (v: unknown): XlsxCell => {
  const n = num(v);
  return typeof n === "number" ? Math.round(n * 100) / 100 : null;
};
const index = (rows: Row[], key: string) => new Map(rows.map((r) => [String(r[key]), r]));

/**
 * The owner's full export as workbook sheets: one sheet per kind of record, with the student,
 * course, instructor and vehicle names looked up beside their ids so the file reads without
 * the app, and an "About" sheet first that says when it was made and whether a sheet hit the cap.
 */
export function tenantExportSheets(data: TenantExportInput, t: ExportT, exportedAt: string, rowCap: number): XlsxSheet[] {
  const yesNo = (v: unknown): XlsxCell => (v === null || v === undefined ? null : v ? t("yes") : t("no"));
  const customers = index(data.customers.rows, "id");
  const courses = index(data.courses.rows, "id");
  const instructors = index(data.instructors.rows, "id");
  const vehicles = index(data.vehicles.rows, "id");
  const enrollments = index(data.enrollments.rows, "id");
  const staff = index(data.staff.rows, "user_id");
  const lessons = index(data.lessons.rows, "id");
  const exams = index(data.exams.rows, "id");
  const requirements = index(data.requirements.rows, "id");

  /** A plan of payment as text: "2027-01-23 1500; 2027-02-22 1834". */
  const plan = (v: unknown): XlsxCell => (Array.isArray(v) ? text(v.map((p: { due_on?: string; amount?: number }) => `${p.due_on} ${p.amount}`).join("; ")) : null);
  const student = (enrollmentId: unknown): XlsxCell => {
    const e = enrollmentId ? enrollments.get(String(enrollmentId)) : undefined;
    return e ? text(customers.get(String(e.customer_id))?.name) : null;
  };
  const person = (id: unknown): XlsxCell => (id ? text(staff.get(String(id))?.full_name) : null);
  const head = (...keys: string[]) => keys.map((k) => t(`col.${k}`));

  const sheets: { key: string; table: Table; rows: XlsxCell[][] }[] = [
    {
      key: "students",
      table: data.enrollments,
      rows: [
        head("student", "phone", "nationalId", "birthOn", "course", "startOn", "fee", "paid", "balance", "lessons", "status", "stoppedAt", "stopReason", "recordedBy", "created", "id"),
        ...data.enrollments.rows.map((r) => {
          const c = customers.get(String(r.customer_id));
          return [
            text(c?.name), text(c?.phone), text(r.national_id), text(r.birth_on), text(courses.get(String(r.course_id))?.name), text(r.start_on), money(r.fee),
            money(r.paid_total), money(r.balance), num(r.lessons_total), text(r.status), text(r.stopped_at), text(r.stop_reason), person(r.created_by), text(r.created_at), text(r.id),
          ];
        }),
      ],
    },
    {
      key: "payments",
      table: data.payments,
      rows: [
        head("created", "student", "amount", "method", "reference", "recordedBy", "cancelledAt", "cancelReason", "id", "clientRef"),
        ...data.payments.rows.map((r) => [
          text(r.created_at), student(r.enrollment_id), money(r.amount), text(r.method), text(r.reference), person(r.created_by), text(r.cancelled_at), text(r.cancel_reason), text(r.id), text(r.client_ref),
        ]),
      ],
    },
    {
      key: "installments",
      table: data.installments,
      rows: [
        head("student", "seq", "dueOn", "amount", "paidAmount", "id"),
        ...data.installments.rows.map((r) => [student(r.enrollment_id), num(r.seq), text(r.due_on), money(r.amount), money(r.paid), text(r.id)]),
      ],
    },
    {
      key: "lessons",
      table: data.lessons,
      rows: [
        head("startsAt", "endsAt", "student", "instructor", "vehicle", "status", "markedAt", "id"),
        ...data.lessons.rows.map((r) => [
          text(r.starts_at), text(r.ends_at), student(r.enrollment_id), text(instructors.get(String(r.instructor_id))?.name),
          text(vehicles.get(String(r.vehicle_id))?.plate), text(r.status), text(r.marked_at), text(r.id),
        ]),
      ],
    },
    {
      key: "extraLessons",
      table: data.extraLessons,
      rows: [
        head("created", "student", "lessons", "amount", "recordedBy", "id"),
        ...data.extraLessons.rows.map((r) => [text(r.created_at), student(r.enrollment_id), num(r.lessons), money(r.amount), person(r.created_by), text(r.id)]),
      ],
    },
    ...(data.replans
      ? [
          {
            key: "replans",
            table: data.replans,
            rows: [
              head("created", "student", "oldParts", "newParts", "discount", "discountReason", "recordedBy", "id"),
              ...data.replans.rows.map((r) => [
                text(r.created_at), student(r.enrollment_id), plan(r.old_parts), plan(r.new_parts), money(r.discount), text(r.reason), text(r.created_by_name), text(r.id),
              ]),
            ],
          },
        ]
      : []),
    ...(data.lessonMoves
      ? [
          {
            key: "lessonMoves",
            table: data.lessonMoves,
            rows: [
              head("created", "student", "oldStart", "newStart", "oldInstructor", "newInstructor", "oldVehicle", "newVehicle", "recordedBy", "id"),
              ...data.lessonMoves.rows.map((r) => [
                text(r.moved_at), student(lessons.get(String(r.lesson_id))?.enrollment_id), text(r.old_starts_at), text(r.new_starts_at),
                text(instructors.get(String(r.old_instructor_id))?.name), text(instructors.get(String(r.new_instructor_id))?.name),
                text(vehicles.get(String(r.old_vehicle_id))?.plate), text(vehicles.get(String(r.new_vehicle_id))?.plate), text(r.moved_by_name), text(r.id),
              ]),
            ],
          },
        ]
      : []),
    {
      key: "skills",
      table: data.skills,
      rows: [
        head("student", "lessonAt", "skill", "created", "id"),
        ...data.skills.rows.map((r) => [student(r.enrollment_id), text(lessons.get(String(r.lesson_id))?.starts_at), text(r.skill), text(r.created_at), text(r.id)]),
      ],
    },
    {
      key: "exams",
      table: data.exams,
      rows: [
        head("student", "kind", "examOn", "place", "result", "created", "id"),
        ...data.exams.rows.map((r) => [student(r.enrollment_id), text(r.kind), text(r.exam_on), text(r.place), text(r.result), text(r.created_at), text(r.id)]),
      ],
    },
    {
      key: "examChecks",
      table: data.examChecks,
      rows: [
        head("student", "kind", "examOn", "requirement", "status", "note", "recordedBy", "updated", "id"),
        ...data.examChecks.rows.map((r) => {
          const x = exams.get(String(r.exam_id));
          return [
            student(x?.enrollment_id), text(x?.kind), text(x?.exam_on), text(requirements.get(String(r.requirement_id))?.name), text(r.state), text(r.note),
            person(r.checked_by), text(r.updated_at), text(r.id),
          ];
        }),
      ],
    },
    {
      key: "requirements",
      table: data.requirements,
      rows: [
        head("name", "nameAm", "nameOm", "kind", "checkedAgainst", "active", "created", "id"),
        ...data.requirements.rows.map((r) => [
          text(r.name), text(r.name_am), text(r.name_om), text(r.kind), text(r.document_kind ?? r.computed_rule), yesNo(r.active), text(r.created_at), text(r.id),
        ]),
      ],
    },
    {
      key: "documents",
      table: data.documents,
      rows: [
        head("student", "kind", "receivedAt", "recordedBy", "id"),
        ...data.documents.rows.map((r) => [student(r.enrollment_id), text(r.kind), text(r.received_at), person(r.received_by), text(r.id)]),
      ],
    },
    {
      key: "courses",
      table: data.courses,
      rows: [
        head("name", "licenceClass", "lessons", "lessonMinutes", "fee", "active", "created", "id"),
        ...data.courses.rows.map((r) => [
          text(r.name), text(r.licence_class), num(r.lessons_total), num(r.lesson_minutes), money(r.fee), yesNo(r.active), text(r.created_at), text(r.id),
        ]),
      ],
    },
    {
      key: "instructors",
      table: data.instructors,
      rows: [
        head("name", "phone", "active", "created", "id"),
        ...data.instructors.rows.map((r) => [text(r.name), text(r.phone), yesNo(r.active), text(r.created_at), text(r.id)]),
      ],
    },
    {
      key: "vehicles",
      table: data.vehicles,
      rows: [
        head("plate", "label", "active", "created", "id"),
        ...data.vehicles.rows.map((r) => [text(r.plate), text(r.label), yesNo(r.active), text(r.created_at), text(r.id)]),
      ],
    },
  ];

  const about: XlsxCell[][] = [
    [t("about.field"), t("about.value")],
    [t("about.business"), data.tenantName],
    [t("about.exportedAt"), exportedAt],
    [t("about.dates"), t("about.datesNote")],
    [],
    [t("about.sheet"), t("about.rows")],
    ...sheets.map((s) => [t(`sheet.${s.key}`), s.rows.length - 1, s.table.truncated ? t("about.truncated", { cap: rowCap }) : null]),
  ];

  return [{ name: t("sheet.about"), rows: about }, ...sheets.map((s) => ({ name: t(`sheet.${s.key}`), rows: s.rows }))];
}
