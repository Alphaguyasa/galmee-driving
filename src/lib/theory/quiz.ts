/** Practice rounds and what the phone remembers of them. No account: a student practises on their own phone. */
import { QUESTIONS, TOPICS, type Question, type Topic } from "./questions";

export const ROUND = 10;
/** A round is good from here on. */
export const GOOD = 8;
/** Below this share of right answers a topic comes up more often. */
const WEAK_BELOW = 0.7;

export type Practice = { /** Question id -> right and wrong answers so far. */ seen: Record<string, [right: number, wrong: number]>; rounds: { day: string; score: number; of: number }[] };
export const noPractice = (): Practice => ({ seen: {}, rounds: [] });

export function readPractice(raw: string | null): Practice {
  if (!raw) return noPractice();
  try {
    const p = JSON.parse(raw) as Partial<Practice> | null;
    const count = (n: unknown): n is number => typeof n === "number" && Number.isInteger(n) && n >= 0;
    const known = new Set(QUESTIONS.map((q) => q.id));
    const seen = Object.fromEntries(Object.entries(p?.seen ?? {}).filter(([id, v]) => known.has(id) && Array.isArray(v) && count(v[0]) && count(v[1])));
    const rounds = (Array.isArray(p?.rounds) ? p.rounds : []).filter((r) => r && typeof r.day === "string" && count(r.score) && count(r.of) && r.of > 0 && r.score <= r.of).slice(-30);
    return { seen, rounds };
  } catch {
    return noPractice();
  }
}

/** Right answers per topic; null for a topic that was never asked. */
export function topicShare(p: Practice, topic: Topic): number | null {
  let right = 0;
  let all = 0;
  for (const q of QUESTIONS) {
    if (q.topic !== topic || !p.seen[q.id]) continue;
    right += p.seen[q.id][0];
    all += p.seen[q.id][0] + p.seen[q.id][1];
  }
  return all === 0 ? null : right / all;
}

export const weakTopics = (p: Practice): Topic[] => TOPICS.filter((t) => (topicShare(p, t) ?? 1) < WEAK_BELOW);

/** How much a question is wanted: new ones and ones that went wrong first, weak topics more. */
function weight(q: Question, p: Practice, weak: ReadonlySet<Topic>): number {
  const [right, wrong] = p.seen[q.id] ?? [0, 0];
  const own = right + wrong === 0 ? 3 : wrong >= right ? 4 : 1;
  return own * (weak.has(q.topic) ? 2 : 1);
}

export type Asked = { question: Question; /** The order the three answers are shown in; 0 is the right one. */ order: number[] };

/** A round of different questions with the answers mixed. `random` gives numbers from 0 up to 1. */
export function newRound(p: Practice, random: () => number, topic: Topic | null = null): Asked[] {
  const weak = new Set(weakTopics(p));
  return QUESTIONS.filter((q) => topic === null || q.topic === topic)
    // Weighted draw without putting back: the largest keys win.
    .map((question) => ({ question, key: Math.pow(Math.max(random(), 1e-9), 1 / weight(question, p, weak)) }))
    .sort((a, b) => b.key - a.key)
    .slice(0, ROUND)
    .map(({ question }) => {
      const order = [0, 1, 2];
      for (let i = order.length - 1; i > 0; i--) {
        const j = Math.floor(random() * (i + 1));
        [order[i], order[j]] = [order[j], order[i]];
      }
      return { question, order };
    });
}

export function answered(p: Practice, id: string, right: boolean): Practice {
  const [r, w] = p.seen[id] ?? [0, 0];
  return { ...p, seen: { ...p.seen, [id]: right ? [r + 1, w] : [r, w + 1] } };
}

export const finished = (p: Practice, day: string, score: number, of: number): Practice => ({ ...p, rounds: [...p.rounds, { day, score, of }].slice(-30) });
