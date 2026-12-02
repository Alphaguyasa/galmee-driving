import { describe, expect, it } from "vitest";
import { createReportFetcher, tileValue } from "@/lib/galmee/report";
import { reportCsv } from "@/lib/galmee/report-csv";
import { chunks, collectionRow, dayRange, DRIVING_REPORTS, installmentRow, runnerClient, SOURCES } from "./reports";

const names = new Map([["e1", { id: "e1", student_name: "Lensa Bekele", student_phone: "0911000001", course_name: "Automobile" }]]);

describe("driving reports", () => {
  it("maps a fee payment to a flat row with the student and course", () => {
    const row = collectionRow(
      { id: "p1", enrollment_id: "e1", created_at: "2026-11-30T08:00:00Z", amount: "1500.00", method: "telebirr", reference: null },
      names,
      (m) => (m === "telebirr" ? "Telebirr" : m),
    );
    expect(row).toEqual({
      id: "p1", created_at: "2026-11-30T08:00:00Z", student: "Lensa Bekele", course: "Automobile", amount: 1500, method: "Telebirr", reference: "",
    });
  });

  it("works out what is still owed on an installment", () => {
    const row = installmentRow({ id: "i1", enrollment_id: "e1", seq: 2, due_on: "2026-12-05", amount: "2500.00", paid: "999.99" }, names);
    expect(row.owed).toBe(1500.01);
    expect(row.phone).toBe("0911000001");
    expect(installmentRow({ id: "i2", enrollment_id: "zz", seq: 1, due_on: "2026-12-05", amount: 100, paid: 100 }, names)).toMatchObject({ student: "", owed: 0 });
  });

  it("turns the kit's UTC range into Addis days for date columns (end exclusive)", () => {
    // Hidar 2019 E.C. = 10 Nov to 9 Dec 2026; Addis midnight is 21:00 UTC the day before.
    expect(dayRange({ from: "2026-11-09T21:00:00.000Z", to: "2026-12-09T21:00:00.000Z" })).toEqual({ fromDay: "2026-11-10", toDay: "2026-12-10" });
  });

  it("splits ids into chunks", () => {
    expect(chunks([1, 2, 3, 4, 5], 2)).toEqual([[1, 2], [3, 4], [5]]);
    expect(chunks([])).toEqual([]);
  });

  it("passes the period to the right runner through the kit fetcher", async () => {
    const seen: unknown[] = [];
    const client = runnerClient({
      [SOURCES.due]: async (range, limit) => {
        seen.push(range, limit);
        return { data: [installmentRow({ id: "i1", enrollment_id: "e1", seq: 1, due_on: "2026-11-20", amount: 3000, paid: 1000 }, names)], error: null };
      },
    });
    const fetcher = createReportFetcher(client);
    const due = DRIVING_REPORTS.find((d) => d.key === "due")!;
    const period = { from: "2026-11-09T21:00:00.000Z", to: "2026-12-09T21:00:00.000Z" };
    const r = await fetcher(due, period);
    expect(seen[0]).toEqual(period);
    expect(seen[1]).toBe(10_001);
    expect(tileValue(due.tiles[0], r.rows)).toBe(2000);
    // No runner for collections in this client and nothing cached: the screen shows its error state.
    await expect(fetcher(DRIVING_REPORTS[0], period)).rejects.toThrow();
  });

  it("reports an unknown source as an error", async () => {
    const res = await runnerClient({}).from("nope").select("*").gte("a", "x").lt("a", "y").order("a").limit(1);
    expect(res.error?.message).toBe("unknown_report_source:nope");
  });

  it("exports the collections report as CSV with every column", () => {
    const def = DRIVING_REPORTS[0];
    const csv = reportCsv([collectionRow({ id: "p1", enrollment_id: "e1", created_at: "2026-11-30T08:00:00Z", amount: 1500, method: "cash" }, names)], def.columns, "en");
    const [header, line] = csv.text.replace(/^\uFEFF/, "").split(/\r?\n/);
    // The date column also gets an Ethiopian-date column next to it.
    expect(header.split(",")).toHaveLength(def.columns.length + 1);
    expect(header).toContain("Date (E.C.)");
    expect(line).toContain("Lensa Bekele");
    expect(line).toContain("1500");
  });
});
