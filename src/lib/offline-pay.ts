import { z } from "zod";
import { PAY_METHODS, SKILLS, type Skill } from "@/server/validation";
import { plainTyped } from "@/lib/galmee/typed-number";

/** Numbers as people type them: "1,250.50" and "12,5". */
const typed = <T extends z.ZodType>(number: T) => z.preprocess(plainTyped, number);

/**
 * Calls that may wait on this phone for the network. `dr_pay` is idempotent on `p_client_ref`; marking a lesson the
 * same way twice, or saving the same skills twice, changes nothing, so those calls take no reference.
 */
export const QUEUEABLE_RPCS = ["dr_pay", "dr_mark_lesson", "dr_set_lesson_skills"] as const;
export type QueueableRpc = (typeof QUEUEABLE_RPCS)[number];
export type LessonMark = "attended" | "missed" | "cancelled";
type Waiting = { rpc: string; args: Record<string, unknown>; state: string };

/** The queue gives every entry a `p_client_ref`, and a lesson entry carries the student's name for the waiting list; the server call takes neither. */
export function toRpcArgs(rpc: string, args: Record<string, unknown>): Record<string, unknown> {
  if (rpc === "dr_mark_lesson") return { p_lesson: args.p_lesson, p_status: args.p_status };
  if (rpc === "dr_set_lesson_skills") return { p_lesson: args.p_lesson, p_skills: args.p_skills };
  return args;
}

/** The mark this phone still has to send for a lesson; the last one counts. */
export function waitingMark(entries: readonly Waiting[], lesson: string): LessonMark | null {
  const last = entries.filter((e) => e.state === "pending" && e.rpc === "dr_mark_lesson" && e.args.p_lesson === lesson).at(-1);
  return last ? (last.args.p_status as LessonMark) : null;
}

/** The skills this phone still has to send for a lesson, all of them as last saved; null when nothing waits. */
export function waitingSkills(entries: readonly Waiting[], lesson: string): Skill[] | null {
  const last = entries.filter((e) => e.state === "pending" && e.rpc === "dr_set_lesson_skills" && e.args.p_lesson === lesson).at(-1);
  if (!last) return null;
  const saved = Array.isArray(last.args.p_skills) ? last.args.p_skills : [];
  return SKILLS.filter((s) => saved.includes(s));
}

const payment = z.object({
  enrollment: z.string().uuid(),
  amount: typed(z.coerce.number().positive().max(100_000_000)),
  method: z.enum(PAY_METHODS),
  reference: z
    .string()
    .trim()
    .max(80)
    .optional()
    .transform((v) => (v ? v : undefined)),
  clientRef: z.string().uuid(),
});

/**
 * Turns the student card's payment form into `dr_pay` arguments with the form's client_ref,
 * so a payment that reached the server but lost its answer is not written twice when its
 * queued copy replays. Null when the form is invalid.
 */
export function payRpcArgs(form: Record<string, unknown>): Record<string, unknown> | null {
  const p = payment.safeParse(form);
  if (!p.success) return null;
  return {
    p_enrollment: p.data.enrollment,
    p_amount: p.data.amount,
    p_method: p.data.method,
    p_reference: p.data.reference,
    p_client_ref: p.data.clientRef,
  };
}

/** The amount of a queued payment, for its line in the waiting list. */
export function queuedAmount(args: Record<string, unknown>): number {
  const n = Number(args.p_amount);
  return Number.isFinite(n) ? n : 0;
}
