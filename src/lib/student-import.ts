import { z } from "zod";
import { phoneSchema } from "@/server/validation";
import { plainNumber } from "@/lib/galmee/typed-number";

/**
 * Bringing an existing student list into the app from Excel (saved as CSV).
 * Each row becomes one registration through `dr_enroll`, so the course fee, the
 * amount already paid and the remaining installments are booked exactly as if the
 * desk had registered the student by hand.
 */

/** Most students one import may add. */
export const IMPORT_MAX_ROWS = 300;

export type ImportField = "fullName" | "phone" | "course" | "start" | "nationalId" | "paid" | "installments" | "firstDue";

/**
 * Column titles accepted in the first row, in English, Amharic and Afaan Oromo.
 * Compared after lower-casing and removing spaces, dots, dashes and underscores.
 */
const HEADER_ALIASES: Record<ImportField, string[]> = {
  fullName: ["fullname", "name", "studentname", "student", "ስም", "ሙሉስም", "የተማሪስም", "maqaa", "maqaaguutuu", "maqaabarataa"],
  phone: ["phone", "phonenumber", "mobile", "telephone", "ስልክ", "ስልክቁጥር", "bilbila", "lakkoofsabilbilaa"],
  course: ["course", "package", "coursepackage", "licence", "license", "ኮርስ", "ፓኬጅ", "koorsii"],
  start: ["start", "startdate", "started", "registered", "registrationdate", "date", "የጀመረበት", "የጀመረበትቀን", "መነሻቀን", "jalqaba", "guyyaajalqabaa"],
  nationalId: ["nationalid", "id", "idno", "idnumber", "kebeleid", "መታወቂያ", "የመታወቂያቁጥር", "eenyummaa", "lakkoofsaeenyummaa"],
  paid: ["paid", "amountpaid", "paidsofar", "alreadypaid", "down", "downpayment", "የተከፈለ", "የከፈለው", "kaffalame", "kanakaffalame"],
  installments: ["installments", "instalments", "numberofinstallments", "ክፍያዎች", "የክፍያብዛት", "kaffaltiiqoodamaa", "qoodamaa"],
  firstDue: ["firstdue", "nextdue", "duedate", "firstduedate", "nextpayment", "የሚቀጥለውክፍያ", "የክፍያቀን", "guyyaakaffaltii"],
};

function headerKey(s: string): string {
  return s.toLowerCase().replace(/[\s._\-()/:]+/g, "");
}

/** Spaces collapsed and case ignored, so "automobile  level 1" finds the course "Automobile Level 1". */
export function courseKey(name: string): string {
  return name.trim().replace(/\s+/g, " ").toLowerCase();
}

function detectDelimiter(firstLine: string): string {
  const counts = [",", ";", "\t"].map((d) => [d, firstLine.split(d).length - 1] as const);
  counts.sort((a, b) => b[1] - a[1]);
  return counts[0][1] > 0 ? counts[0][0] : ",";
}

/**
 * Parses CSV text as saved by Excel or Google Sheets: optional BOM, comma, semicolon or tab
 * separators, quoted fields with doubled quotes and line breaks inside quotes. Blank rows are dropped.
 */
export function parseCsv(text: string): string[][] {
  const src = text.replace(/^﻿/, "");
  const firstLine = src.split(/\r?\n/, 1)[0] ?? "";
  const delim = detectDelimiter(firstLine);
  const rows: string[][] = [];
  let row: string[] = [];
  let field = "";
  let quoted = false;

  for (let i = 0; i < src.length; i++) {
    const c = src[i];
    if (quoted) {
      if (c === '"') {
        if (src[i + 1] === '"') {
          field += '"';
          i++;
        } else {
          quoted = false;
        }
      } else {
        field += c;
      }
    } else if (c === '"' && field === "") {
      quoted = true;
    } else if (c === delim) {
      row.push(field);
      field = "";
    } else if (c === "\n" || c === "\r") {
      if (c === "\r" && src[i + 1] === "\n") i++;
      row.push(field);
      rows.push(row);
      row = [];
      field = "";
    } else {
      field += c;
    }
  }
  if (field !== "" || row.length > 0) {
    row.push(field);
    rows.push(row);
  }
  return rows.filter((r) => r.some((cell) => cell.trim() !== ""));
}

export type ColumnMap = Partial<Record<ImportField, number>>;

/** Finds which column holds which field. Unknown columns are ignored. */
export function mapColumns(header: string[]): ColumnMap {
  const map: ColumnMap = {};
  header.forEach((title, index) => {
    const key = headerKey(title);
    for (const field of Object.keys(HEADER_ALIASES) as ImportField[]) {
      if (map[field] === undefined && HEADER_ALIASES[field].includes(key)) {
        map[field] = index;
        return;
      }
    }
  });
  return map;
}

export type MissingColumn = "fullName" | "course";

export function missingColumns(map: ColumnMap): MissingColumn[] {
  const missing: MissingColumn[] = [];
  if (map.fullName === undefined) missing.push("fullName");
  if (map.course === undefined) missing.push("course");
  return missing;
}

function isoDay(y: number, m: number, d: number): string | null {
  const date = new Date(Date.UTC(y, m - 1, d));
  if (date.getUTCFullYear() !== y || date.getUTCMonth() !== m - 1 || date.getUTCDate() !== d) return null;
  return `${String(y).padStart(4, "0")}-${String(m).padStart(2, "0")}-${String(d).padStart(2, "0")}`;
}

/**
 * A Gregorian date as written in a spreadsheet: 2026-12-13, 13/12/2026, 13.12.2026 or 13-12-2026
 * (day first, as in Ethiopia). Returns YYYY-MM-DD, or null when it is not a real date.
 */
export function parseDay(text: string): string | null {
  const s = text.trim();
  let m = /^(\d{4})-(\d{1,2})-(\d{1,2})$/.exec(s);
  if (m) return isoDay(Number(m[1]), Number(m[2]), Number(m[3]));
  m = /^(\d{1,2})[/.-](\d{1,2})[/.-](\d{4})$/.exec(s);
  if (m) return isoDay(Number(m[3]), Number(m[2]), Number(m[1]));
  return null;
}

/** An amount in birr: "1,500", "1500.50", "ብር 1500" or "1500 ETB". Null when it is not a number. */
export function parseBirr(text: string): number | null {
  const s = plainNumber(text.replace(/ብር|birr|etb|br\.?/gi, "").trim());
  if (s === "") return 0;
  if (!/^\d+(\.\d{1,2})?$/.test(s)) return null;
  return Number(s);
}

function addDays(day: string, n: number): string {
  const d = new Date(`${day}T00:00:00Z`);
  d.setUTCDate(d.getUTCDate() + n);
  return d.toISOString().slice(0, 10);
}

export type ImportCourse = { id: string; name: string; fee: number };

export type ImportStudent = {
  fullName: string;
  phone?: string;
  courseId: string;
  start: string;
  /** The file had no start day: `start` is the day of the import, which is another one when the file comes again. */
  undated?: boolean;
  nationalId?: string;
  paid: number;
  installments: number;
  firstDue?: string;
};

export type RowProblem = "name" | "phone" | "course" | "start" | "paid" | "overpaid" | "installments" | "firstDue" | "phoneTwice";

export type CheckedRow = {
  /** Line number in the file (the header is line 1). */
  line: number;
  fullName: string;
  courseName: string;
  /** What the student still owes after the import. */
  owes: number;
  problems: RowProblem[];
  student?: ImportStudent;
};

/**
 * Checks each data row against the school's courses. Rows with problems are reported,
 * never silently changed. `today` (YYYY-MM-DD) fills an empty start date and is the
 * earliest default for the first installment of what is still owed.
 */
export function checkRows(rows: string[][], map: ColumnMap, courses: ImportCourse[], today: string): CheckedRow[] {
  const byKey = new Map(courses.map((c) => [courseKey(c.name), c]));
  const phoneCourse = new Set<string>();
  const cell = (r: string[], f: ImportField) => (map[f] === undefined ? "" : (r[map[f]!] ?? "").trim());

  return rows.map((r, i) => {
    const problems: RowProblem[] = [];
    const fullName = cell(r, "fullName").replace(/\s+/g, " ");
    if (fullName.length < 2 || fullName.length > 120) problems.push("name");

    const phoneText = cell(r, "phone");
    const phone = phoneText ? phoneSchema.safeParse(phoneText) : null;
    if (phone && !phone.success) problems.push("phone");

    const courseText = cell(r, "course");
    const course = byKey.get(courseKey(courseText));
    if (!course) problems.push("course");

    const startText = cell(r, "start");
    const start = startText ? parseDay(startText) : today;
    if (!start || start > today) problems.push("start");

    const paid = parseBirr(cell(r, "paid"));
    if (paid === null) problems.push("paid");
    else if (course && paid > course.fee) problems.push("overpaid");

    const owes = course && paid !== null ? Math.max(0, course.fee - paid) : 0;

    const countText = cell(r, "installments");
    const installments = countText ? Number(countText) : 1;
    if (owes > 0 && !(Number.isInteger(installments) && installments >= 1 && installments <= 24)) problems.push("installments");

    const dueText = cell(r, "firstDue");
    let firstDue: string | null | undefined;
    if (owes > 0) {
      firstDue = dueText ? parseDay(dueText) : start ? [addDays(start, 30), today].sort()[1] : null;
      if (!firstDue) problems.push("firstDue");
    }

    if (phone?.success && course) {
      const key = `${phone.data}|${course.id}`;
      if (phoneCourse.has(key)) problems.push("phoneTwice");
      phoneCourse.add(key);
    }

    const checked: CheckedRow = { line: i + 2, fullName, courseName: course?.name ?? courseText, owes, problems };
    if (problems.length === 0 && course && start && paid !== null) {
      checked.student = {
        fullName,
        phone: phone?.success ? phone.data : undefined,
        courseId: course.id,
        start,
        ...(startText ? {} : { undated: true }),
        nationalId: cell(r, "nationalId").slice(0, 40) || undefined,
        paid,
        installments: owes > 0 ? installments : 0,
        firstDue: firstDue ?? undefined,
      };
    }
    return checked;
  });
}

const day = z.string().regex(/^\d{4}-\d{2}-\d{2}$/);

/** What the browser sends to the server: only rows that passed the check. Checked again there. */
export const importPayloadSchema = z
  .array(
    z.object({
      fullName: z.string().trim().min(2).max(120),
      phone: phoneSchema.optional(),
      courseId: z.uuid(),
      start: day,
      undated: z.boolean().optional(),
      nationalId: z.string().trim().max(40).optional(),
      paid: z.number().min(0).max(100_000_000),
      installments: z.number().int().min(0).max(24),
      firstDue: day.optional(),
    }),
  )
  .min(1)
  .max(IMPORT_MAX_ROWS);

/**
 * The same row always gets the same reference, so importing a file twice (or again after a
 * dropped connection) never registers a student twice: `dr_enroll` returns the first one.
 */
export async function rowRef(tenant: string, s: ImportStudent): Promise<string> {
  const text = [tenant, s.fullName.toLowerCase(), s.phone ?? "", s.courseId, s.undated ? "" : s.start].join("|");
  const hash = new Uint8Array(await crypto.subtle.digest("SHA-256", new TextEncoder().encode(text)));
  const b = hash.slice(0, 16);
  b[6] = (b[6] & 0x0f) | 0x50; // version 5 style (name-based)
  b[8] = (b[8] & 0x3f) | 0x80; // RFC 4122 variant
  const hex = Array.from(b, (x) => x.toString(16).padStart(2, "0")).join("");
  return `${hex.slice(0, 8)}-${hex.slice(8, 12)}-${hex.slice(12, 16)}-${hex.slice(16, 20)}-${hex.slice(20)}`;
}

/** First row of the blank file offered for download. Amharic and Oromo titles are accepted too. */
export const TEMPLATE_HEADER = ["Full name", "Phone", "Course", "Start date", "National ID", "Paid", "Installments", "First due"];

/** The blank file as CSV text, with a BOM so Excel opens it as UTF-8 (Ethiopic names stay readable). */
export function templateCsv(): string {
  return `﻿${TEMPLATE_HEADER.join(",")}\r\n`;
}
