const KNOWN = [
  "name_required", "bad_date", "course_not_found", "bad_amount", "overpayment", "bad_installments", "bad_document",
  "already_enrolled", "enrollment_not_found", "enrollment_not_active", "instructor_not_found", "vehicle_not_found",
  "no_lessons_left", "student_busy", "instructor_busy", "vehicle_busy", "bad_status", "lesson_not_found",
  "lesson_cancelled", "lesson_in_future", "lesson_not_attended", "bad_skill", "exam_pending", "exam_not_found", "exam_done", "not_allowed",
  "not_demo_tenant", "already_loaded", "bad_file", "file_missing",
  "requirement_not_found", "auto_requirement", "note_required", "bad_requirement", "reason_required", "payment_not_found", "bad_lessons", "lesson_marked", "lesson_past", "plan_mismatch",
] as const;

export type DrivingErrorKey = (typeof KNOWN)[number] | "generic" | "locked" | "name_taken" | "phone_taken" | "phone_of_other" | "plate_taken";

/** Turns a database error message into a translation key; anything unknown stays generic. */
export function drivingErrorKey(message: string | undefined): DrivingErrorKey {
  // The school may not record right now: the subscription is not paid, or Galmee holds the account.
  if (/^(locked|paused)$/.test(message?.trim() ?? "")) return "locked";
  return KNOWN.find((code) => message?.includes(code)) ?? "generic";
}
