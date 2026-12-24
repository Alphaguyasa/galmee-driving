import { z } from "zod";
import { MAX_SERIES, REPEATS } from "@/lib/lesson-series";
import { plainTyped } from "@/lib/galmee/typed-number";

/** Numbers as people type them: "1,250.50" and "12,5". */
const typed = <T extends z.ZodType>(number: T) => z.preprocess(plainTyped, number);

export const MIN_PASSWORD = 10;

export const credentialsSchema = z.object({
  email: z.string().trim().toLowerCase().email().max(254),
  password: z.string().max(128),
});

export const signupSchema = credentialsSchema.extend({
  password: z.string().min(MIN_PASSWORD).max(128),
});

// Ethiopian mobile/landline: 09xxxxxxxx, 07xxxxxxxx or +2519xxxxxxxx; spaces and dashes allowed.
export const phoneSchema = z
  .string()
  .trim()
  .transform((v) => v.replace(/[\s-]/g, ""))
  .pipe(z.string().regex(/^(\+251|0)[1-9]\d{8}$/));

export const onboardingSchema = z.object({
  schoolName: z.string().trim().min(2).max(120),
  fullName: z.string().trim().min(2).max(120),
  phone: phoneSchema,
});

export function formToObject(formData: FormData, keys: readonly string[]) {
  return Object.fromEntries(keys.map((k) => [k, formData.get(k) ?? ""]));
}

const uuid = z.string().uuid();
const optionalText = (max: number) =>
  z
    .string()
    .trim()
    .max(max)
    .transform((v) => v || undefined);
const optionalUuid = z.union([z.literal(""), uuid]).transform((v) => v || undefined);
export const day = z.string().regex(/^\d{4}-\d{2}-\d{2}$/);
const optionalDay = z.union([z.literal(""), day]).transform((v) => v || undefined);
const optionalPhone = z.union([z.literal(""), phoneSchema]).transform((v) => v || undefined);

export const uuidParam = uuid;
export const searchParam = z.string().trim().max(60);

export const PAY_METHODS = ["cash", "telebirr", "cbe_birr", "bank", "other"] as const;
export const DOCUMENT_KINDS = ["id_card", "photo", "medical", "education"] as const;
export type DocumentKind = (typeof DOCUMENT_KINDS)[number];
/** Skills an instructor can tick after an attended lesson, in teaching order. Same list as the dr_lesson_skills check. */
export const SKILLS = ["controls", "mirrors", "steering", "gears", "reversing", "hill_start", "parking", "traffic"] as const;
export type Skill = (typeof SKILLS)[number];
export const EXAM_KINDS = ["theory", "practical"] as const;

export const enrollSchema = z.object({
  name: z.string().trim().min(2).max(120),
  phone: optionalPhone,
  nationalId: optionalText(40),
  course: uuid,
  start: day,
  down: z.union([z.literal(""), typed(z.coerce.number().min(0).max(100_000_000))]).transform((v) => (v === "" ? 0 : v)),
  method: z.enum(PAY_METHODS),
  installments: z.coerce.number().int().min(0).max(24),
  firstDue: optionalDay,
  birthOn: optionalDay.optional(),
  documents: z.array(z.enum(DOCUMENT_KINDS)).max(4),
  clientRef: uuid,
});

export const updateStudentSchema = z.object({ enrollment: uuid, name: z.string().trim().min(2).max(120), phone: optionalPhone });

export const bookLessonSchema = z.object({
  enrollment: uuid,
  instructor: uuid,
  vehicle: optionalUuid,
  date: day,
  time: z.string().regex(/^([01]\d|2[0-3]):[0-5]\d$/),
  count: z.coerce.number().int().min(1).max(MAX_SERIES),
  repeat: z.enum(REPEATS),
  clientRef: uuid,
});

export const moveLessonSchema = bookLessonSchema.pick({ instructor: true, vehicle: true, date: true, time: true }).extend({ lesson: uuid });

const reason = z.string().trim().min(3).max(200);
const parts = z.array(z.object({ due_on: day, amount: z.number().positive().max(1_000_000) })).max(24);
export const replanSchema = z.object({
  enrollment: uuid,
  discount: z.union([z.literal(""), typed(z.coerce.number().min(0).max(1_000_000))]).transform((v) => (v === "" ? 0 : v)),
  reason: z.union([z.literal(""), reason]).optional().transform((v) => v || undefined),
  // The form writes them as JSON; an empty text means that they do not add up yet.
  parts: z.string().max(4000).transform((text, ctx) => {
    try {
      const read = parts.safeParse(JSON.parse(text));
      if (read.success) return read.data;
    } catch {}
    ctx.addIssue({ code: "custom", message: "parts" });
    return z.NEVER;
  }),
  clientRef: uuid,
});
export const cancelPaymentSchema = z.object({ enrollment: uuid, payment: uuid, reason });
export const moveExamSchema = z.object({ enrollment: uuid, exam: uuid, examOn: day, place: optionalText(120) });
export const cancelExamSchema = z.object({ enrollment: uuid, exam: uuid });
export const stopStudentSchema = z.object({ enrollment: uuid, reason, balance: z.enum(["", "keep", "close"]) });
export const resumeStudentSchema = z.object({ enrollment: uuid });
export const addLessonsSchema = z.object({
  enrollment: uuid,
  lessons: z.coerce.number().int().min(1).max(100),
  amount: z.union([z.literal(""), typed(z.coerce.number().min(0).max(1_000_000))]).transform((v) => (v === "" ? 0 : v)),
  due: day,
  clientRef: uuid,
});


export const addExamSchema = z.object({
  enrollment: uuid,
  kind: z.enum(EXAM_KINDS),
  examOn: day,
  place: optionalText(120),
  clientRef: uuid,
});

export const examResultSchema = z.object({ exam: uuid, result: z.enum(["passed", "failed"]) });

export const documentSchema = z.object({
  enrollment: uuid,
  kind: z.enum(DOCUMENT_KINDS),
  received: z.enum(["true", "false"]),
});

export const attachScanSchema = z.object({
  enrollment: uuid,
  kind: z.enum(DOCUMENT_KINDS),
  path: z.string().max(200),
});

export const coverSchema = z.array(z.object({ lesson: uuid, instructor: uuid })).min(1).max(40);

export const courseSchema = z.object({
  name: z.string().trim().min(2).max(120),
  licenceClass: optionalText(40),
  lessonsTotal: z.coerce.number().int().min(1).max(500),
  lessonMinutes: z.coerce.number().int().min(15).max(240),
  fee: typed(z.coerce.number().min(0).max(100_000_000)),
});

export const instructorSchema = z.object({ name: z.string().trim().min(2).max(120), phone: optionalPhone });
export const vehicleSchema = z.object({ plate: z.string().trim().min(2).max(20), label: optionalText(60) });
export const toggleSchema = z.object({ id: uuid, active: z.enum(["true", "false"]) });

export const birthDateSchema = z.object({ enrollment: uuid, birthOn: optionalDay });
export const examCheckSchema = z.object({ exam: uuid, requirement: uuid, state: z.enum(["ok", "waived", "missing"]), note: optionalText(200) });
export const remindSchema = z.object({ exams: z.array(uuid).min(1).max(200) });
export const moveSchema = z.object({ id: uuid, step: z.enum(["up", "down"]) });
/** What an exam requirement is checked against: one of the papers, something the app works out, or a tick by hand. */
export const REQUIREMENT_CHECKS = ["manual", ...DOCUMENT_KINDS, "balance_zero", "age_18"] as const;
export type RequirementCheck = (typeof REQUIREMENT_CHECKS)[number];
export const requirementSchema = z.object({
  id: optionalUuid,
  name: z.string().trim().min(2).max(80),
  nameAm: optionalText(80),
  nameOm: optionalText(80),
  check: z.enum(REQUIREMENT_CHECKS).transform((c) =>
    c === "manual"
      ? { kind: "manual" as const, documentKind: null, computedRule: null }
      : c === "balance_zero" || c === "age_18"
        ? { kind: "computed" as const, documentKind: null, computedRule: c }
        : { kind: "document" as const, documentKind: c, computedRule: null },
  ),
  sort: z.union([z.literal(""), typed(z.coerce.number().int().min(0).max(10_000))]).transform((v) => (v === "" ? 1000 : v)),
});
