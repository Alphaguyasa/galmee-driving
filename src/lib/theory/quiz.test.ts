import { describe, expect, it } from "vitest";
import { QUESTIONS, TOPICS } from "./questions";
import { answered, finished, newRound, noPractice, readPractice, ROUND, topicShare, weakTopics } from "./quiz";

/** The same row of numbers every time. */
const row = (seed: number) => () => ((seed = (seed * 16807) % 2147483647) - 1) / 2147483646;

describe("the questions", () => {
  it("are complete in three languages, with three different answers and a reason", () => {
    expect(new Set(QUESTIONS.map((q) => q.id)).size).toBe(QUESTIONS.length);
    for (const q of QUESTIONS) for (const lang of ["am", "om", "en"] as const) {
      expect(q[lang], `${q.id} ${lang}`).toHaveLength(5);
      expect(q[lang].every((s) => s.trim().length > 1), `${q.id} ${lang}`).toBe(true);
      expect(new Set(q[lang].slice(1, 4)).size, `${q.id} ${lang}`).toBe(3);
    }
    for (const q of QUESTIONS) expect(/[\u1200-\u137f]/.test(q.am.join("")) && !/[\u1200-\u137f]/.test(q.om.join("") + q.en.join("")), q.id).toBe(true);
  });
  it("fill a round in every topic where one can be chosen", () => {
    for (const t of TOPICS) expect(QUESTIONS.filter((q) => q.topic === t).length, t).toBeGreaterThanOrEqual(7);
  });
});

describe("a round", () => {
  it("has different questions and every order of the answers", () => {
    const orders = new Set<string>();
    for (let s = 1; s < 60; s++) {
      const round = newRound(noPractice(), row(s));
      expect(new Set(round.map((r) => r.question.id)).size).toBe(ROUND);
      for (const r of round) orders.add(r.order.join(""));
    }
    expect(orders.size).toBe(6);
  });

  it("asks weak topics and missed questions more often", () => {
    let p = noPractice();
    for (const q of QUESTIONS) p = answered(p, q.id, q.topic !== "vehicle");
    expect(weakTopics(p)).toEqual(["vehicle"]);
    let vehicle = 0;
    for (let s = 1; s <= 200; s++) vehicle += newRound(p, row(s)).filter((r) => r.question.topic === "vehicle").length;
    // By chance alone it would be about 1.5 of 10.
    expect(vehicle / 200).toBeGreaterThan(3.5);
  });

  it("keeps to one topic when asked", () => expect(newRound(noPractice(), row(5), "rules").every((r) => r.question.topic === "rules")).toBe(true));
});

describe("what the phone remembers", () => {
  it("counts per topic and keeps thirty rounds", () => {
    let p = answered(answered(noPractice(), "s-stop", true), "s-give-way", false);
    expect(topicShare(p, "signs")).toBe(0.5);
    expect(topicShare(p, "rules")).toBeNull();
    for (let i = 0; i < 40; i++) p = finished(p, "2026-12-23", 7, 10);
    expect(p.rounds).toHaveLength(30);
    expect(readPractice(JSON.stringify(p))).toEqual(p);
  });
  it("ignores what is broken", () => {
    for (const bad of [null, "", "{", "null", "[]", '{"seen":{"gone":[1,1],"s-stop":["x",1]},"rounds":[{"day":1}]}']) expect(readPractice(bad)).toEqual(noPractice());
  });
});
