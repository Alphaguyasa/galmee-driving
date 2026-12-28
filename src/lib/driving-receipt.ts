import type { ReceiptData, ReceiptLang } from "@/lib/galmee/receipt";

/** Short printable reference for a payment id: "DR-" and its first 8 hex digits, upper case. */
export function paymentRef(id: string): string {
  return `DR-${id.replaceAll("-", "").slice(0, 8).toUpperCase()}`;
}

export type PaymentReceipt = {
  id: string;
  enrollmentId: string;
  amount: number;
  method: string;
  reference: string | null;
  createdAt: string;
  studentName: string;
  studentPhone: string | null;
  courseName: string;
  fee: number;
  /** What the student still owed right after this payment. */
  balanceAfter: number;
  /** Set when the payment was cancelled later. */
  cancelled: { at: string; reason: string } | null;
};

/**
 * What the student still owed right after one payment: today's balance plus every
 * payment made after it, without what raised the balance later (a cancelled payment,
 * extra lessons), and with what was let off later (a discount, a closed balance). Works from today's balance, so a reprint always agrees with the
 * student card.
 */
export function balanceAfterPayment(
  balanceNow: number,
  payment: { id: string; createdAt: string },
  all: { id: string; amount: number; createdAt: string }[],
  raised: readonly { amount: number; at: string }[] = [],
  letOff: readonly { amount: number; at: string }[] = [],
): number {
  const at = Date.parse(payment.createdAt);
  const later = all.filter((p) => p.id !== payment.id && Date.parse(p.createdAt) > at);
  const sum = later.reduce((a, p) => a + (Number(p.amount) || 0), 0);
  const since = (list: readonly { amount: number; at: string }[]) => list.filter((r) => Date.parse(r.at) > at).reduce((a, r) => a + r.amount, 0);
  return Math.round((balanceNow + sum - since(raised) + since(letOff)) * 100) / 100;
}

/** The fee receipt for one course payment, ready for `<Receipt>`. */
export function feeReceiptData(
  p: PaymentReceipt,
  opts: { tenant: ReceiptData["tenant"]; lang: ReceiptLang; ethDate: string; lineLabel: string; footer?: string },
): ReceiptData {
  return {
    tenant: opts.tenant,
    no: paymentRef(p.id),
    kind: "fee",
    lines: [{ name: `${opts.lineLabel}: ${p.courseName}`, total: p.amount }],
    totals: { due: p.amount, paid: p.amount, method: p.method, balanceAfter: p.balanceAfter },
    customer: { name: p.studentName, phone: p.studentPhone ?? undefined },
    ethDate: opts.ethDate,
    gregDate: new Intl.DateTimeFormat("en-GB", { day: "numeric", month: "short", year: "numeric", timeZone: "Africa/Addis_Ababa" }).format(new Date(p.createdAt)),
    lang: opts.lang,
    footer: opts.footer,
  };
}
