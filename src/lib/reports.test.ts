import { describe, expect, it } from "vitest";
import { createReportFetcher, tileValue } from "@/lib/galmee/report";
import { reportCsv } from "@/lib/galmee/report-csv";
import { collectionRow, completeLessons, dayRange, DRIVING_REPORTS, installmentRow, instructorLessonRows, instructorPassRows, runnerClient, SOURCES, vehicleRows } from "./reports";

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

describe("instructor reports", () => {
  const lesson = (enrollment: string, instructor: string, name: string, day: string, status = "attended", minutes = 45) => ({
    enrollment_id: enrollment,
    instructor_id: instructor,
    instructor_name: name,
    starts_at: `${day}T06:00:00Z`,
    ends_at: new Date(Date.parse(`${day}T06:00:00Z`) + minutes * 60000).toISOString(),
    status,
  });

  it("counts lessons, hours and students per instructor, busiest first", () => {
    const rows = instructorLessonRows([
      lesson("e1", "i1", "Getachew", "2026-12-01"),
      lesson("e1", "i1", "Getachew", "2026-12-02", "attended", 90),
      lesson("e2", "i1", "Getachew", "2026-12-03", "missed"),
      lesson("e2", "i2", "Almaz", "2026-12-03"),
      lesson("e3", "i2", "Almaz", "2026-12-04", "cancelled"),
      lesson("e1", "i3", "Kebede", "2026-12-05", "attended", 60),
      lesson("e2", "i3", "Kebede", "2026-12-05", "attended", 60),
      lesson("e3", "i3", "Kebede", "2026-12-06", "attended", 60),
    ]);
    expect(rows.map((r) => [r.instructor, r.attended, r.hours, r.students, r.missed, r.cancelled])).toEqual([
      ["Kebede", 3, 3, 3, 0, 0],
      ["Getachew", 2, 2.3, 1, 1, 0],
      ["Almaz", 1, 0.8, 1, 0, 1],
    ]);
  });

  it("gives each exam to the instructor who taught most of that student's lessons", () => {
    const lessons = [
      lesson("e1", "i1", "Getachew", "2026-11-01"),
      lesson("e1", "i1", "Getachew", "2026-11-02"),
      lesson("e1", "i2", "Almaz", "2026-11-03"),
      lesson("e2", "i2", "Almaz", "2026-11-01"),
      lesson("e3", "i1", "Getachew", "2026-11-01"), // tie on e3: the later lesson wins
      lesson("e3", "i2", "Almaz", "2026-11-05"),
    ];
    const rows = instructorPassRows(
      [
        { id: "x1", enrollment_id: "e1", exam_on: "2026-12-01", kind: "practical", result: "passed" },
        { id: "x2", enrollment_id: "e1", exam_on: "2026-12-01", kind: "theory", result: "failed" },
        { id: "x3", enrollment_id: "e2", exam_on: "2026-12-02", kind: "practical", result: "passed" },
        { id: "x4", enrollment_id: "e3", exam_on: "2026-12-03", kind: "practical", result: "passed" },
        { id: "x5", enrollment_id: "e4", exam_on: "2026-12-03", kind: "theory", result: "failed" }, // no lessons
        { id: "x6", enrollment_id: "e2", exam_on: "2026-12-04", kind: "theory", result: "pending" }, // no result yet
      ],
      lessons,
    );
    expect(rows.map((r) => [r.instructor, r.exams, r.passed, r.failed, r.pass_rate])).toEqual([
      ["Almaz", 2, 2, 0, 100],
      ["Getachew", 2, 1, 1, 50],
      ["", 1, 0, 1, 0],
    ]);
  });
});

describe("completeLessons", () => {
  it("keeps complete view rows and drops rows with a missing key column", () => {
    const full = { enrollment_id: "e", instructor_id: "i", instructor_name: null, starts_at: "2026-12-01T05:00:00Z", ends_at: "2026-12-01T06:00:00Z", status: "attended" };
    expect(completeLessons([full, { ...full, instructor_id: null }, { ...full, starts_at: null }])).toEqual([full]);
  });
});

describe("vehicleRows", () => {
  const drive = (vehicle: string | null, day: string, status = "attended", minutes = 60) => ({
    vehicle_id: vehicle, vehicle_plate: vehicle ? `P-${vehicle}` : null, starts_at: `${day}T06:00:00Z`, ends_at: new Date(Date.parse(`${day}T06:00:00Z`) + minutes * 60000).toISOString(), status,
  });
  const cars = [{ id: "a", plate: "P-a", label: "Vitz" }, { id: "b", plate: "P-b", label: null }, { id: "c", plate: "P-c", label: "Corolla" }];

  it("lists hours, days used and days standing still while other cars taught, idlest first", () => {
    const rows = vehicleRows(
      [
        drive("a", "2026-12-01"), drive("a", "2026-12-01", "attended", 45), drive("a", "2026-12-02"), drive("a", "2026-12-03"),
        drive("b", "2026-12-02"), drive("b", "2026-12-05", "missed"), drive(null, "2026-12-06"), drive("old", "2026-12-01"),
      ],
      cars,
      "2026-11-30T21:00:00Z",
    );
    expect(rows.map((r) => [r.vehicle, r.lessons, r.hours, r.days, r.idle, r.missed])).toEqual([
      ["P-c Corolla", 0, 0, 0, 3, 0],
      ["P-b", 1, 1, 1, 2, 1],
      ["P-old", 1, 1, 1, 2, 0],
      ["P-a Vitz", 4, 3.8, 3, 0, 0],
    ]);
  });

  it("shows every car as used 0 days when nothing was taught", () => {
    expect(vehicleRows([], cars, "2026-11-30T21:00:00Z").map((r) => [r.days, r.idle])).toEqual([[0, 0], [0, 0], [0, 0]]);
  });
});
