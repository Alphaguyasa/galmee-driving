/**
 * The driving school's reports for the Galmee report screen: fees collected in a period and
 * installments falling due in a period (what is still owed on them). The kit fetches
 * `from(view).select().gte().lt().order().limit()`; here each "view" name is a small runner
 * that does the real query and hands back flat rows with the student's name. RLS does the
 * tenant filtering, as everywhere else.
 */

import { dayOf, type ReportClient, type ReportDef, type ReportRow } from "@/lib/galmee/report";

export type Range = { from: string; to: string };
type RunnerResult = { data: ReportRow[] | null; error: { message: string } | null };
/** Runs one report query. `range` is null when the kit did not filter by date. */
export type SourceRunner = (range: Range | null, limit: number) => PromiseLike<RunnerResult>;

/** A ReportClient over named runners, so the kit's fetcher (cache, stale copy, row cap) is reused as is. */
export function runnerClient(runners: Record<string, SourceRunner>): ReportClient {
  return {
    from(view: string) {
      const run = runners[view];
      const range: Partial<Range> = {};
      const filter = {
        gte(_c: string, v: string) {
          range.from = v;
          return filter;
        },
        lt(_c: string, v: string) {
          range.to = v;
          return filter;
        },
        order() {
          return filter;
        },
        limit(n: number): PromiseLike<RunnerResult> {
          if (!run) return Promise.resolve({ data: null, error: { message: `unknown_report_source:${view}` } });
          const r = range.from && range.to ? { from: range.from, to: range.to } : null;
          return run(r, n);
        },
      };
      return { select: () => filter };
    },
    rpc(fn: string) {
      return { limit: () => Promise.resolve({ data: null, error: { message: `unknown_report_source:${fn}` } }) };
    },
  };
}

/**
 * The Addis Ababa days a UTC range covers, for `date` columns: `fromDay <= d < toDay`.
 * The kit's `to` is exclusive, so its day is the first day after the period.
 */
export function dayRange(range: Range): { fromDay: string; toDay: string } {
  return { fromDay: dayOf(range.from), toDay: dayOf(range.to) };
}

const num = (v: unknown) => {
  const n = typeof v === "number" ? v : Number(v);
  return Number.isFinite(n) ? n : 0;
};
const cents = (n: number) => Math.round(n * 100) / 100;

export type StudentName = { id: string; student_name: string | null; student_phone?: string | null; course_name?: string | null };
type Names = Map<string, StudentName>;

/** One fee payment with the student's name and course. */
export function collectionRow(
  r: { id: string; enrollment_id: string; created_at: string; amount: unknown; method: string; reference?: string | null },
  names: Names,
  methodLabel: (method: string) => string = (m) => m,
): ReportRow {
  const s = names.get(r.enrollment_id);
  return {
    id: r.id,
    created_at: r.created_at,
    student: s?.student_name ?? "",
    course: s?.course_name ?? "",
    amount: num(r.amount),
    method: methodLabel(r.method),
    reference: r.reference ?? "",
  };
}

/** One installment due in the period: what was due, what is paid, what is still owed. */
export function installmentRow(
  r: { id: string; enrollment_id: string; seq: number; due_on: string; amount: unknown; paid: unknown },
  names: Names,
): ReportRow {
  const s = names.get(r.enrollment_id);
  const amount = num(r.amount);
  const paid = num(r.paid);
  return {
    id: r.id,
    due_on: r.due_on,
    student: s?.student_name ?? "",
    phone: s?.student_phone ?? "",
    seq: r.seq,
    amount,
    paid,
    owed: cents(Math.max(amount - paid, 0)),
  };
}

type LessonLike = { enrollment_id: string; instructor_id: string; instructor_name: string | null; starts_at: string; ends_at: string; status: string };

type ViewLesson = { [K in keyof LessonLike]: LessonLike[K] | null };

/** Lesson rows from the `dr_lesson_board` view (whose columns are typed nullable), keeping only complete ones. */
export function completeLessons(rows: ViewLesson[]): LessonLike[] {
  return rows.flatMap((l) =>
    l.enrollment_id && l.instructor_id && l.starts_at && l.ends_at && l.status
      ? [{ enrollment_id: l.enrollment_id, instructor_id: l.instructor_id, instructor_name: l.instructor_name, starts_at: l.starts_at, ends_at: l.ends_at, status: l.status }]
      : [],
  );
}

/**
 * Lessons per instructor in the period: attended, missed by the student, cancelled, hours
 * actually taught and how many students they taught. One row per instructor, busiest first.
 */
export function instructorLessonRows(lessons: LessonLike[]): ReportRow[] {
  const by = new Map<string, { name: string; attended: number; missed: number; cancelled: number; minutes: number; students: Set<string>; first: string }>();
  for (const l of lessons) {
    const r =
      by.get(l.instructor_id) ??
      { name: l.instructor_name ?? "", attended: 0, missed: 0, cancelled: 0, minutes: 0, students: new Set<string>(), first: l.starts_at };
    if (l.status === "attended") {
      r.attended++;
      r.minutes += Math.max(0, (Date.parse(l.ends_at) - Date.parse(l.starts_at)) / 60000);
      r.students.add(l.enrollment_id);
    } else if (l.status === "missed") r.missed++;
    else if (l.status === "cancelled") r.cancelled++;
    if (l.starts_at < r.first) r.first = l.starts_at;
    by.set(l.instructor_id, r);
  }
  return [...by]
    .map(([id, r]) => ({
      id,
      created_at: r.first,
      instructor: r.name,
      attended: r.attended,
      hours: Math.round((r.minutes / 60) * 10) / 10,
      students: r.students.size,
      missed: r.missed,
      cancelled: r.cancelled,
    }))
    .sort((a, b) => b.attended - a.attended || String(a.instructor).localeCompare(String(b.instructor)));
}

/**
 * Exam results in the period per instructor. A student's exam counts for the instructor who
 * taught most of that student's attended lessons (ties: the one who taught the latest lesson).
 * Exams of students with no attended lesson are counted under an empty instructor name.
 */
export function instructorPassRows(
  exams: { id: string; enrollment_id: string; exam_on: string; kind: string; result: string }[],
  lessons: LessonLike[],
): ReportRow[] {
  const taught = new Map<string, Map<string, { name: string; count: number; last: string }>>();
  for (const l of lessons) {
    if (l.status !== "attended") continue;
    const per = taught.get(l.enrollment_id) ?? new Map();
    const t = per.get(l.instructor_id) ?? { name: l.instructor_name ?? "", count: 0, last: l.starts_at };
    t.count++;
    if (l.starts_at > t.last) t.last = l.starts_at;
    per.set(l.instructor_id, t);
    taught.set(l.enrollment_id, per);
  }
  const mainInstructor = (enrollment: string): { id: string; name: string } => {
    const per = taught.get(enrollment);
    if (!per) return { id: "", name: "" };
    const [id, t] = [...per].sort((a, b) => b[1].count - a[1].count || b[1].last.localeCompare(a[1].last))[0];
    return { id, name: t.name };
  };
  const by = new Map<string, { name: string; exams: number; passed: number; failed: number; theory: number; practical: number; first: string }>();
  for (const x of exams) {
    if (x.result !== "passed" && x.result !== "failed") continue;
    const who = mainInstructor(x.enrollment_id);
    const r = by.get(who.id) ?? { name: who.name, exams: 0, passed: 0, failed: 0, theory: 0, practical: 0, first: x.exam_on };
    r.exams++;
    if (x.result === "passed") r.passed++;
    else r.failed++;
    if (x.kind === "theory") r.theory++;
    else r.practical++;
    if (x.exam_on < r.first) r.first = x.exam_on;
    by.set(who.id, r);
  }
  return [...by]
    .map(([id, r]) => ({
      id: id || "none",
      exam_on: r.first,
      instructor: r.name,
      exams: r.exams,
      passed: r.passed,
      failed: r.failed,
      pass_rate: r.exams ? Math.round((r.passed / r.exams) * 100) : 0,
      theory: r.theory,
      practical: r.practical,
    }))
    .sort((a, b) => b.exams - a.exams || String(a.instructor).localeCompare(String(b.instructor)));
}

type VehicleLesson = { vehicle_id: string | null; vehicle_plate: string | null; starts_at: string | null; ends_at: string | null; status: string | null };

/**
 * How each car was used: lessons given and hours driven, the days it worked, and the days it stood still
 * while the school was teaching with other cars. A car in use with no lesson at all is listed too, because
 * that is the one to ask about. Only attended lessons count; most idle days first.
 */
export function vehicleRows(lessons: readonly VehicleLesson[], cars: readonly { id: string; plate: string; label: string | null }[], from: string): ReportRow[] {
  type Use = { plate: string; label: string; lessons: number; minutes: number; days: Set<string>; missed: number };
  const by = new Map<string, Use>(cars.map((c) => [c.id, { plate: c.plate, label: c.label ?? "", lessons: 0, minutes: 0, days: new Set<string>(), missed: 0 }]));
  const drivingDays = new Set<string>();
  for (const l of lessons) {
    if (!l.vehicle_id || !l.starts_at || !l.ends_at) continue;
    const use = by.get(l.vehicle_id) ?? { plate: l.vehicle_plate ?? "", label: "", lessons: 0, minutes: 0, days: new Set<string>(), missed: 0 };
    by.set(l.vehicle_id, use);
    if (l.status === "missed") use.missed++;
    if (l.status !== "attended") continue;
    const day = dayOf(l.starts_at);
    drivingDays.add(day);
    use.days.add(day);
    use.lessons++;
    use.minutes += Math.max(0, (Date.parse(l.ends_at) - Date.parse(l.starts_at)) / 60000);
  }
  return [...by]
    .map(([id, u]) => ({
      id, starts_at: from, vehicle: [u.plate, u.label].filter(Boolean).join(" "), lessons: u.lessons, hours: Math.round((u.minutes / 60) * 10) / 10,
      days: u.days.size, idle: drivingDays.size - u.days.size, missed: u.missed,
    }))
    .sort((a, b) => b.idle - a.idle || a.hours - b.hours || a.vehicle.localeCompare(b.vehicle));
}

const L = (en: string, am: string, om: string) => ({ en, am, om });
const STUDENT = { key: "student", label: L("Student", "ተማሪ", "Barataa") } as const;

export const SOURCES = { collections: "dr:collections", due: "dr:due", instructorLessons: "dr:instructor-lessons", passRate: "dr:pass-rate", vehicles: "dr:vehicles" } as const;

export const DRIVING_REPORTS: ReportDef[] = [
  {
    key: "collections",
    title: L("Fees collected", "የተሰበሰበ ክፍያ", "Kaffaltii walitti qabame"),
    source: { view: SOURCES.collections },
    tiles: [
      { key: "amount", label: L("Collected", "የተሰበሰበ", "Kan walitti qabame"), agg: "sum", col: "amount", money: true },
      { key: "count", label: L("Payments", "ክፍያዎች", "Kaffaltii"), agg: "count" },
      { key: "avg", label: L("Average", "አማካይ", "Giddugaleessa"), agg: "avg", col: "amount", money: true },
    ],
    columns: [
      { key: "created_at", label: L("Date", "ቀን", "Guyyaa"), eth_date: true },
      STUDENT,
      { key: "course", label: L("Course", "ኮርስ", "Koorsii") },
      { key: "amount", label: L("Amount", "መጠን", "Hanga"), money: true },
      { key: "method", label: L("Paid by", "የተከፈለበት", "Kan ittiin kaffalame") },
      { key: "reference", label: L("Reference", "ማጣቀሻ", "Ragaa") },
    ],
  },
  {
    key: "due",
    title: L("Installments due", "የሚደርሱ ክፍያዎች", "Qoodama kaffaltii ga'an"),
    source: { view: SOURCES.due },
    dateCol: "due_on",
    tiles: [
      { key: "owed", label: L("Still owed", "ያልተከፈለ", "Kan hin kaffalamin"), agg: "sum", col: "owed", money: true },
      { key: "amount", label: L("Falling due", "የሚደርስ", "Kan ga'u"), agg: "sum", col: "amount", money: true },
      { key: "paid", label: L("Already paid", "የተከፈለ", "Kan kaffalame"), agg: "sum", col: "paid", money: true },
      { key: "count", label: L("Installments", "ክፍያዎች", "Qoodama"), agg: "count" },
    ],
    columns: [
      { key: "due_on", label: L("Due", "የሚደርስበት", "Guyyaa ga'u"), eth_date: true },
      STUDENT,
      { key: "phone", label: L("Phone", "ስልክ", "Bilbila") },
      { key: "seq", label: L("No.", "ቁ.", "Lak.") },
      { key: "amount", label: L("Amount", "መጠን", "Hanga"), money: true },
      { key: "paid", label: L("Paid", "የተከፈለ", "Kaffalame"), money: true },
      { key: "owed", label: L("Owed", "ቀሪ", "Hafe"), money: true },
    ],
  },
  {
    key: "instructor-lessons",
    title: L("Lessons by instructor", "ትምህርቶች በአሰልጣኝ", "Barnoota leenjisaan"),
    source: { view: SOURCES.instructorLessons },
    dateCol: "starts_at",
    tiles: [
      { key: "attended", label: L("Lessons taught", "የተሰጡ ትምህርቶች", "Barnoota kenname"), agg: "sum", col: "attended" },
      { key: "hours", label: L("Hours", "ሰዓታት", "Sa'aatii"), agg: "sum", col: "hours" },
      { key: "missed", label: L("Missed by students", "ተማሪዎች ያመለጡ", "Kan barattoonni dhaban"), agg: "sum", col: "missed" },
    ],
    columns: [
      { key: "instructor", label: L("Instructor", "አሰልጣኝ", "Leenjisaa") },
      { key: "attended", label: L("Taught", "የተሰጡ", "Kenname") },
      { key: "hours", label: L("Hours", "ሰዓታት", "Sa'aatii") },
      { key: "students", label: L("Students", "ተማሪዎች", "Barattoota") },
      { key: "missed", label: L("Missed", "ያመለጡ", "Dhabame") },
      { key: "cancelled", label: L("Cancelled", "የተሰረዙ", "Haqame") },
    ],
  },
  {
    key: "vehicles",
    title: L("Vehicles", "ተሽከርካሪዎች", "Konkolaattota"),
    source: { view: SOURCES.vehicles },
    dateCol: "starts_at",
    tiles: [
      { key: "hours", label: L("Hours driven", "የተነዱ ሰዓታት", "Sa'aatii oofame"), agg: "sum", col: "hours" },
      { key: "lessons", label: L("Lessons", "ትምህርቶች", "Barnoota"), agg: "sum", col: "lessons" },
      { key: "idle", label: L("Days standing still", "ሳይሠሩ የቆሙበት ቀናት", "Guyyoota dhaabatan"), agg: "sum", col: "idle" },
    ],
    columns: [
      { key: "vehicle", label: L("Vehicle", "ተሽከርካሪ", "Konkolaataa") },
      { key: "lessons", label: L("Lessons", "ትምህርቶች", "Barnoota") },
      { key: "hours", label: L("Hours", "ሰዓታት", "Sa'aatii") },
      { key: "days", label: L("Days used", "የሠራበት ቀናት", "Guyyoota hojjete") },
      { key: "idle", label: L("Days standing still", "የቆመበት ቀናት", "Guyyoota dhaabate") },
      { key: "missed", label: L("Missed by students", "ተማሪዎች ያመለጡ", "Kan barattoonni dhaban") },
    ],
  },
  {
    key: "pass-rate",
    title: L("Pass rate by instructor", "የማለፍ መጠን በአሰልጣኝ", "Sadarkaa darbuu leenjisaan"),
    source: { view: SOURCES.passRate },
    dateCol: "exam_on",
    tiles: [
      { key: "exams", label: L("Exams with a result", "ውጤት ያላቸው ፈተናዎች", "Qormaata bu'aa qabu"), agg: "sum", col: "exams" },
      { key: "passed", label: L("Passed", "ያለፉ", "Darban"), agg: "sum", col: "passed" },
      { key: "failed", label: L("Failed", "የወደቁ", "Kufan"), agg: "sum", col: "failed" },
    ],
    columns: [
      { key: "instructor", label: L("Instructor", "አሰልጣኝ", "Leenjisaa") },
      { key: "exams", label: L("Exams", "ፈተናዎች", "Qormaata") },
      { key: "passed", label: L("Passed", "ያለፉ", "Darban") },
      { key: "failed", label: L("Failed", "የወደቁ", "Kufan") },
      { key: "pass_rate", label: L("Pass %", "ያለፉ %", "Darban %") },
      { key: "theory", label: L("Theory", "ቲዎሪ", "Tiyoorii") },
      { key: "practical", label: L("Practical", "ተግባራዊ", "Hojii irratti") },
    ],
  },
];
