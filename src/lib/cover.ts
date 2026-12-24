/** Handing out the lessons of an instructor who is not coming: same time, same car, somebody who is free. */
export type CoverLesson = { id: string; instructor_id: string; starts_at: string; ends_at: string };

const overlap = (a: CoverLesson, b: CoverLesson) => Date.parse(a.starts_at) < Date.parse(b.ends_at) && Date.parse(b.starts_at) < Date.parse(a.ends_at);

/** Who can take this lesson, given who has already been picked for the others. */
export function whoIsFree(lesson: CoverLesson, day: readonly CoverLesson[], instructors: readonly string[], picks: ReadonlyMap<string, string>): string[] {
  const clash = day.filter((l) => l.id !== lesson.id && overlap(l, lesson));
  const busy = new Set(clash.map((l) => picks.get(l.id) || l.instructor_id));
  return instructors.filter((i) => !busy.has(i));
}

/** A first proposal: the lessons in order, each to who is free and has the fewest lessons that day. Lessons nobody can take are left out. */
export function proposeCover(open: readonly CoverLesson[], day: readonly CoverLesson[], instructors: readonly string[]): Map<string, string> {
  const load = new Map(instructors.map((i) => [i, day.filter((l) => l.instructor_id === i).length]));
  const picks = new Map<string, string>();
  for (const l of [...open].sort((a, b) => a.starts_at.localeCompare(b.starts_at))) {
    const best = whoIsFree(l, day, instructors, picks).sort((a, b) => load.get(a)! - load.get(b)!)[0];
    if (!best) continue;
    picks.set(l.id, best);
    load.set(best, load.get(best)! + 1);
  }
  return picks;
}
