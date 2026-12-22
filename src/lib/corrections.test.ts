import { describe, expect, it } from "vitest";
import { cancelledAsMoney, isMissing } from "./corrections";
import { balanceAfterPayment } from "./driving-receipt";
import { cashDay } from "./galmee/cash-day";

const cancel = { paymentId: "p1", enrollmentId: "e", amount: 700, method: "cash", reason: "twice", at: "2026-12-22T10:00:00Z" };

describe("cancelled payments in the day's cash", () => {
  it("takes the money from the person who had recorded it", () => {
    const paid = [
      { userId: "clerk", amount: 700, method: "cash", current: true },
      { userId: "clerk", amount: 700, method: "cash", current: true },
      { userId: "owner", amount: 50, method: "telebirr", current: true },
    ];
    const day = cashDay([...paid, ...cancelledAsMoney([cancel], new Map([["p1", "clerk"]]))]);
    expect(day.cash).toBe(700);
    expect(day.people.find((p) => p.key === "clerk")?.cash).toBe(700);
    expect(day.total).toBe(750);
  });
});

describe("balance on a reprinted receipt", () => {
  const payments = [
    { id: "a", amount: 1000, createdAt: "2026-12-01T08:00:00Z" },
    { id: "b", amount: 700, createdAt: "2026-12-02T08:00:00Z" },
    { id: "c", amount: 700, createdAt: "2026-12-02T08:01:00Z" },
  ];
  it("ignores what was cancelled or added to the fee after it", () => {
    // Fee 5000: after a 4000, after b 3300, after c 2600; c cancelled later (3300) and 800 of extra lessons sold (4100).
    const raised = [{ amount: 700, at: "2026-12-03T08:00:00Z" }, { amount: 800, at: "2026-12-04T08:00:00Z" }];
    expect(balanceAfterPayment(4100, { id: "a", createdAt: payments[0].createdAt }, payments, raised)).toBe(4000);
    expect(balanceAfterPayment(4100, { id: "c", createdAt: payments[2].createdAt }, payments, raised)).toBe(2600);
  });
});

describe("isMissing", () => {
  it("knows a database without the tables from a real failure", () => {
    expect(isMissing({ code: "PGRST205" })).toBe(true);
    expect(isMissing({ code: "42501" })).toBe(false);
    expect(isMissing(null)).toBe(false);
  });
});
