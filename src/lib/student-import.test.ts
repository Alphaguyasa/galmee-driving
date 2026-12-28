import { describe, expect, it } from "vitest";
import {
  checkRows,
  importPayloadSchema,
  mapColumns,
  missingColumns,
  parseBirr,
  parseCsv,
  parseDay,
  rowRef,
  TEMPLATE_HEADER,
  templateCsv,
} from "./student-import";

const AUTO = { id: "11111111-2222-4333-8444-555555555555", name: "Automobile Level 1", fee: 12000 };
const MOTO = { id: "aaaaaaaa-bbbb-4ccc-8ddd-eeeeeeeeeeee", name: "Motorcycle", fee: 5000 };
const TODAY = "2026-12-13";

function check(csv: string) {
  const [header, ...rows] = parseCsv(csv);
  return checkRows(rows, mapColumns(header), [AUTO, MOTO], TODAY);
}

describe("parseCsv", () => {
  it("reads Excel CSV with BOM, quotes, semicolons and CRLF", () => {
    expect(parseCsv('﻿Name;Course\r\n"Abebe, K";"Moto ""X"""\r\n\r\n')).toEqual([
      ["Name", "Course"],
      ["Abebe, K", 'Moto "X"'],
    ]);
  });
});

describe("columns", () => {
  it("knows English, Amharic and Oromo titles", () => {
    expect(mapColumns(["ሙሉ ስም", "ስልክ", "ኮርስ"])).toEqual({ fullName: 0, phone: 1, course: 2 });
    expect(mapColumns(["Maqaa", "Bilbila", "Koorsii", "Kaffalame"])).toEqual({ fullName: 0, phone: 1, course: 2, paid: 3 });
  });
  it("the blank file maps every field", () => {
    const map = mapColumns(parseCsv(templateCsv())[0]);
    expect(Object.keys(map)).toHaveLength(TEMPLATE_HEADER.length);
    expect(missingColumns(map)).toEqual([]);
  });
  it("says which required columns are missing", () => {
    expect(missingColumns(mapColumns(["Phone"]))).toEqual(["fullName", "course"]);
  });
});

describe("parseDay and parseBirr", () => {
  it("reads ISO and day-first dates, refusing impossible ones", () => {
    expect(parseDay("2026-12-01")).toBe("2026-12-01");
    expect(parseDay("1/12/2026")).toBe("2026-12-01");
    expect(parseDay("01.12.2026")).toBe("2026-12-01");
    expect(parseDay("31/02/2026")).toBeNull();
    expect(parseDay("12/31/2026")).toBeNull();
    expect(parseDay("Tahsas 4")).toBeNull();
  });
  it("reads birr amounts", () => {
    expect(parseBirr("1,500")).toBe(1500);
    expect(parseBirr("ብር 2500.50")).toBe(2500.5);
    expect(parseBirr("3000 ETB")).toBe(3000);
    expect(parseBirr("")).toBe(0);
    expect(parseBirr("half")).toBeNull();
  });
});

describe("checkRows", () => {
  it("accepts a fully paid student and a student who still owes", () => {
    const rows = check(
      "Full name,Phone,Course,Start date,Paid,Installments,First due\n" +
        "Hana Tesfaye,0911 234 567,automobile  level 1,01/12/2026,12000,,\n" +
        "Bekele Abera,,Motorcycle,2026-11-20,2000,3,2026-12-20\n",
    );
    expect(rows.map((r) => r.problems)).toEqual([[], []]);
    expect(rows[0].student).toEqual({
      fullName: "Hana Tesfaye", phone: "0911234567", courseId: AUTO.id, start: "2026-12-01",
      nationalId: undefined, paid: 12000, installments: 0, firstDue: undefined,
    });
    expect(rows[1].owes).toBe(3000);
    expect(rows[1].student).toMatchObject({ phone: undefined, paid: 2000, installments: 3, firstDue: "2026-12-20" });
  });
  it("fills an empty start with today and the first due 30 days after start, never in the past", () => {
    const [a, b] = check("Name,Course,Start,Paid\nAlemu Desta,Motorcycle,,0\nSara Ali,Motorcycle,01/09/2026,1000\n");
    expect(a.student).toMatchObject({ start: TODAY, installments: 1, firstDue: "2027-01-12" });
    expect(b.student).toMatchObject({ start: "2026-09-01", firstDue: TODAY });
  });
  it("reports every problem on a row", () => {
    const [row] = check("Name,Phone,Course,Start,Paid,Installments\nX,12345,Truck,2027-01-01,abc,30\n");
    expect(row.problems).toEqual(["name", "phone", "course", "start", "paid"]);
    expect(row.student).toBeUndefined();
  });
  it("refuses more than the fee, bad installment counts and the same phone twice on one course", () => {
    const rows = check(
      "Name,Phone,Course,Paid,Installments,First due\n" +
        "Hana T,0911234567,Motorcycle,6000,,\n" +
        "Hana T,0911234567,Motorcycle,0,0,\n" +
        "Abel M,0922000000,Motorcycle,0,2,32/12/2026\n",
    );
    expect(rows.map((r) => r.problems)).toEqual([["overpaid"], ["installments", "phoneTwice"], ["firstDue"]]);
  });
  it("produces rows the server accepts", () => {
    const rows = check("Name,Phone,Course,Paid\nHana Tesfaye,0911234567,Motorcycle,500\n");
    expect(importPayloadSchema.safeParse(rows.map((r) => r.student)).success).toBe(true);
  });
});

describe("rowRef", () => {
  it("gives the same row the same uuid, and different rows different ones", async () => {
    const s = { fullName: "Hana Tesfaye", phone: "0911234567", courseId: AUTO.id, start: "2026-12-01", paid: 0, installments: 1 };
    const a = await rowRef("t1", s);
    expect(a).toMatch(/^[0-9a-f]{8}-[0-9a-f]{4}-5[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/);
    expect(await rowRef("t1", { ...s, fullName: "hana tesfaye" })).toBe(a);
    expect(await rowRef("t2", s)).not.toBe(a);
    expect(await rowRef("t1", { ...s, courseId: MOTO.id })).not.toBe(a);
  });

  it("knows a row without a start day again on another day", async () => {
    const read = (csv: string, today: string) => {
      const [header, ...rows] = parseCsv(csv);
      return checkRows(rows, mapColumns(header), [AUTO], today)[0].student!;
    };
    const file = "Full name,Course\nHana Tesfaye,Automobile Level 1";
    const [first, again] = [read(file, "2026-12-13"), read(file, "2026-12-14")];
    expect([first.start, again.start]).toEqual(["2026-12-13", "2026-12-14"]);
    expect(await rowRef("t1", again)).toBe(await rowRef("t1", first));
    const dated = "Full name,Course,Start date\nHana Tesfaye,Automobile Level 1,2026-12-01";
    expect(await rowRef("t1", read(dated, "2026-12-13"))).not.toBe(await rowRef("t1", first));
  });
});

it("reads a sheet with decimal commas", () => {
  expect([parseBirr("2500,50"), parseBirr("ብር 2500,5"), parseBirr("12,500"), parseBirr("1,2500")]).toEqual([2500.5, 2500.5, 12500, null]);
});
