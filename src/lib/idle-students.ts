/** Students with lessons left and none booked: who has waited longest since the last lesson they came to (or since they registered). */
export function longestWaiting<S extends { id: string; start_on: string }>(
  students: readonly S[],
  attended: readonly { enrollment_id: string; starts_at: string }[],
): (S & { last_lesson_at: string | null })[] {
  const last = new Map<string, string>();
  for (const l of attended) if (l.starts_at > (last.get(l.enrollment_id) ?? "")) last.set(l.enrollment_id, l.starts_at);
  return students
    .map((s) => ({ ...s, last_lesson_at: last.get(s.id) ?? null }))
    .sort((a, b) => (a.last_lesson_at ?? a.start_on).localeCompare(b.last_lesson_at ?? b.start_on));
}
