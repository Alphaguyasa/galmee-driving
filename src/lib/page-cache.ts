/**
 * Keeps the main screens on the phone (see public/sw.js) so the desk can open the
 * board, today's schedule and the cards of today's students after switching the
 * phone on with no network, and take a course payment there (it waits in the queue).
 */

/** Re-cache at most once a minute while the desk moves around the app. */
export const WARM_INTERVAL_MS = 60_000;

/** Pages the service worker keeps fresh. Today's students' cards are added from the schedule. */
export const WARM_PATHS = ["/", "/schedule", "/exams"] as const;

/** At most this many student cards are kept from today's schedule. */
export const WARM_STUDENT_LIMIT = 30;

const STUDENT_LINK = /\/students\/([0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12})(?![0-9a-f/-])/g;

/**
 * Student card paths linked from a page, first appearance first, without duplicates.
 * The same pattern is used in public/sw.js (a plain script that cannot import this file).
 */
export function studentLinks(html: string, limit = WARM_STUDENT_LIMIT): string[] {
  const seen = new Set<string>();
  for (const m of html.matchAll(STUDENT_LINK)) {
    seen.add(`/students/${m[1]}`);
    if (seen.size >= limit) break;
  }
  return [...seen];
}

export function shouldWarm(lastWarmedAt: number | null, now: number, online: boolean): boolean {
  if (!online) return false;
  return lastWarmedAt === null || now - lastWarmedAt >= WARM_INTERVAL_MS;
}

type Messenger = { postMessage(message: unknown): void };

function worker(): Messenger | null {
  if (typeof navigator === "undefined" || !("serviceWorker" in navigator)) return null;
  return navigator.serviceWorker.controller;
}

/** Asks the service worker to fetch and keep fresh copies of the offline pages. */
export function warmPages(target: Messenger | null = worker()): boolean {
  if (!target) return false;
  target.postMessage({ type: "warm" });
  return true;
}

/** Page caches written by public/sw.js (any version). */
export const PAGE_CACHE_PREFIX = "galmee-pages-";

/**
 * Removes every cached page on logout, so the next login on a shared phone never
 * sees the previous school's students, balances or exam dates.
 */
export async function forgetPages(
  store: Pick<CacheStorage, "keys" | "delete"> | null = typeof caches === "undefined" ? null : caches,
  target: Messenger | null = worker(),
): Promise<void> {
  target?.postMessage({ type: "forget-pages" });
  if (!store) return;
  const keys = await store.keys();
  await Promise.all(keys.filter((k) => k.startsWith(PAGE_CACHE_PREFIX)).map((k) => store.delete(k)));
}
