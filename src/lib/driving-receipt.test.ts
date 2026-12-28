import { describe, expect, it } from "vitest";
import { receiptModel } from "@/lib/galmee/receipt";
import { balanceAfterPayment, feeReceiptData, paymentRef, type PaymentReceipt } from "./driving-receipt";

const payments = [
  { id: "c3", amount: 1500, createdAt: "2026-11-30T09:00:00Z" },
  { id: "b2", amount: 2000, createdAt: "2026-11-20T09:00:00Z" },
  { id: "a1", amount: 3000, createdAt: "2026-11-10T09:00:00Z" },
];

describe("paymentRef", () => {
  it("prints a short upper-case reference", () => {
    expect(paymentRef("0a1b2c3d-4e5f-6789-abcd-ef0123456789")).toBe("DR-0A1B2C3D");
  });
});

describe("balanceAfterPayment", () => {
  it("adds back every later payment to today's balance", () => {
    expect(balanceAfterPayment(500, { id: "a1", createdAt: payments[2].createdAt }, payments)).toBe(4000);
    expect(balanceAfterPayment(500, { id: "b2", createdAt: payments[1].createdAt }, payments)).toBe(2000);
  });
  it("is today's balance for the newest payment", () => {
    expect(balanceAfterPayment(500, { id: "c3", createdAt: payments[0].createdAt }, payments)).toBe(500);
  });
});

describe("balanceAfterPayment, when less was agreed later", () => {
  it("prints the balance of that day, not one with a discount nobody had given yet", () => {
    const first = { id: "a1", createdAt: payments[2].createdAt };
    const off = [{ amount: 700, at: "2026-11-25T09:00:00Z" }];
    // 7,500 was the price: 3,000 paid leaves 4,500, whatever was let off on the 25th.
    expect(balanceAfterPayment(300, first, payments, [], off)).toBe(4500);
    expect(balanceAfterPayment(300, { id: "c3", createdAt: payments[0].createdAt }, payments, [], off)).toBe(300);
    expect(balanceAfterPayment(300, first, payments, [{ amount: 800, at: "2026-11-26T09:00:00Z" }], off)).toBe(3700);
  });
});

describe("feeReceiptData", () => {
  const p: PaymentReceipt = {
    id: "0a1b2c3d-4e5f-6789-abcd-ef0123456789", enrollmentId: "e1", amount: 2000, method: "telebirr", reference: null,
    createdAt: "2026-11-20T09:00:00Z", studentName: "Lensa Tadesse", studentPhone: "0911 111 111",
    courseName: "Automobile (Level 1)", fee: 6500, balanceAfter: 1500,
  cancelled: null,
  };
  it("prints one course line, the method and what is still owed", () => {
    const m = receiptModel(feeReceiptData(p, { tenant: { name: "Abdi Driving School" }, lang: "en", ethDate: "Hidar 11, 2019", lineLabel: "Course payment" }));
    expect(m.title).toBe("Fee receipt");
    expect(m.meta[0]).toEqual({ label: "Receipt no.", value: "DR-0A1B2C3D" });
    expect(m.meta).toContainEqual({ label: "Customer", value: "Lensa Tadesse" });
    expect(m.lines).toEqual([{ name: "Course payment: Automobile (Level 1)", detail: null, total: "2,000.00" }]);
    expect(m.totals).toContainEqual({ label: "Method", value: "Telebirr" });
    expect(m.totals).toContainEqual({ label: "Balance owed", value: "1,500.00 ETB" });
    expect(m.meta).toContainEqual({ label: "Hidar 11, 2019", value: "(20 Nov 2026)" });
  });
  it("uses the Amharic strings", () => {
    const m = receiptModel(feeReceiptData(p, { tenant: { name: "ት/ቤት" }, lang: "am", ethDate: "ኅዳር 11, 2019", lineLabel: "የኮርስ ክፍያ" }));
    expect(m.title).toBe("የክፍያ ደረሰኝ");
    expect(m.totals).toContainEqual({ label: "ቀሪ ዱቤ", value: "1,500.00 ብር" });
  });
});
