import { describe, expect, it } from "vitest";
import { noRates, payOf, readRates, signedAmount, teachingOf, writeRates, type TaughtLesson } from "./instructor-pay";

const lesson = (instructorId: string, day: string, status = "attended", minutes = 50): TaughtLesson => ({ instructorId, day, status, startsAt: `${day}T06:00:00Z`, endsAt: new Date(Date.parse(`${day}T06:00:00Z`) + minutes * 60_000).toISOString() });
const people = [{ id: "b", name: "Bekele", active: true }, { id: "a", name: "Almaz", active: true }, { id: "g", name: "Girma", active: false }, { id: "h", name: "Hana", active: false }];

describe("instructor pay", () => {
  const rows = teachingOf([lesson("a", "2026-12-01"), lesson("a", "2026-12-01"), lesson("a", "2026-12-02", "missed"), lesson("a", "2026-12-03", "cancelled"), lesson("g", "2026-12-01"), lesson("gone", "2026-12-01")], people);

  it("counts what was taught, with those who left but taught this month", () => {
    expect(rows.map((r) => [r.name, r.lessons, r.hours, r.days, r.missed])).toEqual([["Almaz", 2, 1.7, 1, 1], ["Bekele", 0, 0, 0, 0], ["Girma", 1, 0.8, 1, 0]]);
  });

  it("multiplies by lesson or hour and adds or takes off the other amount", () => {
    const rates = { ...noRates(), rate: { a: "1,250.50" }, other: { a: "-500" } };
    expect(payOf(rows[0], rates)).toBe(2001);
    expect(payOf(rows[0], { ...rates, way: "hour", other: {} })).toBe(2125.85);
    expect(payOf(rows[1], rates)).toBeNull();
    expect(payOf(rows[0], { ...rates, other: { a: "five" } })).toBeNull();
  });

  it("reads signs", () => expect(["", "300", "+300", "-1,000", "−5", "-", "x"].map(signedAmount)).toEqual([0, 300, 300, -1000, -5, null, null]));

  it("keeps the rates, not the extras of the month", () => {
    const r = { way: "hour" as const, rate: { a: "200" }, other: { a: "50" } };
    expect(readRates(writeRates(r))).toEqual({ ...r, other: {} });
    for (const bad of [null, "", "{", "[]", '{"rate":{"a":5}}']) expect(readRates(bad)).toEqual(noRates());
  });
});
