"use client";

import { useCallback, useMemo, useRef, useState, useSyncExternalStore } from "react";
import { useTranslations } from "next-intl";
import { Check, X } from "lucide-react";
import { RoadSign } from "@/components/theory/road-sign";
import { Button } from "@/components/ui/button";
import { addisDay } from "@/lib/galmee/eth-calendar";
import { TOPICS, type Topic } from "@/lib/theory/questions";
import { answered, finished, GOOD, newRound, noPractice, readPractice, ROUND, topicShare, weakTopics, type Asked, type Practice } from "@/lib/theory/quiz";
import { cn } from "@/lib/utils";

const KEY = "galmee_theory";
const CHANGED = "galmee:theory";
/** Used only when the browser refuses storage. */
let memory: string | null = null;

const read = () => {
  try {
    return localStorage.getItem(KEY) ?? memory;
  } catch {
    return memory;
  }
};
const watch = (onChange: () => void) => {
  window.addEventListener(CHANGED, onChange);
  window.addEventListener("storage", onChange);
  return () => {
    window.removeEventListener(CHANGED, onChange);
    window.removeEventListener("storage", onChange);
  };
};
function keep(p: Practice) {
  memory = JSON.stringify(p);
  try {
    localStorage.setItem(KEY, memory);
  } catch {
    // Private mode: the results last until the page is closed.
  }
  window.dispatchEvent(new Event(CHANGED));
}

/** Rounds of ten questions with the answer and the reason after each one. Results stay on this phone. */
export function TheoryPractice({ lang }: { lang: "am" | "om" | "en" }) {
  const t = useTranslations("theory");
  const raw = useSyncExternalStore(watch, read, () => null);
  const practice = useMemo(() => (raw ? readPractice(raw) : noPractice()), [raw]);
  const [round, setRound] = useState<Asked[]>([]);
  const [at, setAt] = useState(0);
  const [picked, setPicked] = useState<number | null>(null);
  const [score, setScore] = useState(0);
  const top = useRef<HTMLHeadingElement>(null);
  const focusTop = useCallback(() => requestAnimationFrame(() => top.current?.focus()), []);

  const start = (topic: Topic | null) => {
    setRound(newRound(readPractice(read()), Math.random, topic));
    setAt(0);
    setPicked(null);
    setScore(0);
    focusTop();
  };
  const asked = round[at];

  function pick(answer: number) {
    if (!asked || picked !== null) return;
    setPicked(answer);
    const right = answer === 0;
    if (right) setScore((s) => s + 1);
    keep(answered(readPractice(read()), asked.question.id, right));
  }
  function next() {
    if (at + 1 === round.length) keep(finished(readPractice(read()), addisDay(), score, round.length));
    setAt(at + 1);
    setPicked(null);
    focusTop();
  }

  if (asked) {
    const [question, ...rest] = asked.question[lang];
    const answers = rest.slice(0, 3);
    const why = rest[3];
    return (
      <section aria-labelledby="question" className="grid gap-4">
        <p className="num text-sm text-muted-foreground">{t("at", { at: at + 1, of: round.length, score })}</p>
        {asked.question.sign ? <RoadSign sign={asked.question.sign} label={t("signPicture")} className="mx-auto size-40" /> : null}
        <h2 id="question" ref={top} tabIndex={-1} className="text-xl leading-snug font-bold outline-none">
          {question}
        </h2>
        <ul className="grid gap-2">
          {asked.order.map((a) => {
            const isRight = picked !== null && a === 0;
            const isWrong = picked === a && a !== 0;
            return (
              <li key={a}>
                <button
                  type="button"
                  disabled={picked !== null}
                  onClick={() => pick(a)}
                  className={cn(
                    "flex min-h-14 w-full items-center gap-3 rounded-md border-2 bg-card px-4 py-3 text-left focus-visible:ring-[3px] focus-visible:ring-ring/50 focus-visible:outline-none",
                    isRight && "border-money-in font-semibold",
                    isWrong && "border-destructive",
                  )}
                >
                  <span className="min-w-0 flex-1 break-words">{answers[a]}</span>
                  {isRight ? <Check className="size-5 shrink-0 text-money-in" aria-label={t("isRight")} /> : null}
                  {isWrong ? <X className="size-5 shrink-0 text-destructive" aria-label={t("isWrong")} /> : null}
                </button>
              </li>
            );
          })}
        </ul>
        <div aria-live="polite" className="grid gap-3">
          {picked !== null ? (
            <>
              <p className="rounded-md bg-accent p-3">
                <span className="font-bold">{t(picked === 0 ? "right" : "wrong")}</span> {why}
              </p>
              <Button type="button" size="lg" className="min-h-12" onClick={next}>
                {t(at + 1 === round.length ? "result" : "next")}
              </Button>
            </>
          ) : null}
        </div>
      </section>
    );
  }

  const weak = weakTopics(practice);
  const last = practice.rounds.slice(-5).reverse();
  return (
    <section className="grid gap-5">
      {round.length > 0 ? (
        <div className="grid gap-1 rounded-md border bg-card p-4">
          <h2 ref={top} tabIndex={-1} className="num text-2xl font-bold outline-none">
            {t("score", { score, of: round.length })}
          </h2>
          <p>{t(score >= Math.ceil((round.length * GOOD) / ROUND) ? "good" : "more")}</p>
          {weak.length > 0 ? <p className="text-sm">{t("weak", { topics: weak.map((w) => t(`topics.${w}`)).join(", ") })}</p> : null}
        </div>
      ) : (
        <h2 ref={top} tabIndex={-1} className="sr-only">
          {t("start")}
        </h2>
      )}
      <Button type="button" size="lg" className="min-h-14 text-lg" onClick={() => start(null)}>
        {t(round.length > 0 ? "again" : "start")}
      </Button>
      <div className="grid gap-2">
        <h3 className="font-semibold">{t("oneTopic")}</h3>
        <ul className="grid gap-2 sm:grid-cols-2">
          {TOPICS.map((topic) => {
            const share = topicShare(practice, topic);
            return (
              <li key={topic}>
                <Button type="button" variant="outline" className="h-auto min-h-12 w-full justify-between gap-3 whitespace-normal" onClick={() => start(topic)}>
                  <span className="text-left">{t(`topics.${topic}`)}</span>
                  <span className="num">{share === null ? "–" : `${Math.round(share * 100)}%`}</span>
                </Button>
              </li>
            );
          })}
        </ul>
      </div>
      {last.length > 0 ? (
        <p className="num text-sm">
          {t("lastRounds")}: {last.map((r) => `${r.score}/${r.of}`).join(" · ")}
        </p>
      ) : null}
      <p className="text-sm text-muted-foreground">{t("onlyPhone")}</p>
    </section>
  );
}
