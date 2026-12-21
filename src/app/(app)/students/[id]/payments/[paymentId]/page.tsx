import Link from "next/link";
import { notFound } from "next/navigation";
import { getLocale, getTranslations } from "next-intl/server";
import { CheckCircle2 } from "lucide-react";
import { ReceiptWidthToggle, receiptWidthParam } from "@/components/driving/receipt-width-toggle";
import { PrintReceiptButton } from "@/components/galmee/print-receipt-button";
import { Receipt } from "@/components/galmee/receipt";
import type { Locale } from "@/i18n/config";
import { feeReceiptData, paymentRef } from "@/lib/driving-receipt";
import { formatEthiopianDate } from "@/lib/ethiopian-date";
import { getPaymentReceipt } from "@/server/dal/driving";
import { getSession } from "@/server/dal/session";
import { uuidParam } from "@/server/validation";

const RECEIPT_ID = "fee-receipt";

export default async function PaymentReceiptPage({
  params,
  searchParams,
}: {
  params: Promise<{ id: string; paymentId: string }>;
  searchParams: Promise<{ w?: string; new?: string }>;
}) {
  const [{ id, paymentId }, sp] = await Promise.all([params, searchParams]);
  if (!uuidParam.safeParse(id).success || !uuidParam.safeParse(paymentId).success) notFound();
  const width = receiptWidthParam(sp.w);

  const [{ tenant }, t, locale, payment] = await Promise.all([
    getSession(),
    getTranslations("receipt"),
    getLocale() as Promise<Locale>,
    getPaymentReceipt(paymentId, id),
  ]);
  if (!payment) notFound();

  const data = feeReceiptData(payment, {
    tenant: { name: tenant.name },
    lang: locale,
    ethDate: formatEthiopianDate(payment.createdAt, locale),
    lineLabel: t("lineLabel"),
    footer: payment.balanceAfter <= 0 ? t("settled") : undefined,
  });
  const href = `/students/${payment.enrollmentId}/payments/${payment.id}`;

  return (
    <div className="grid max-w-md gap-4 print:p-0">
      <Link
        href={`/students/${payment.enrollmentId}`}
        className="inline-flex min-h-12 items-center text-primary underline underline-offset-4 print:hidden"
      >
        {t("back", { name: payment.studentName })}
      </Link>
      {sp.new === "1" ? (
        <p role="status" className="flex items-center gap-2 rounded-md border border-money-in p-3 text-money-in print:hidden">
          <CheckCircle2 className="size-5 shrink-0" aria-hidden />
          {t("saved")}
        </p>
      ) : null}
      <h1 className="sr-only">{t("title", { ref: paymentRef(payment.id) })}</h1>
      <ReceiptWidthToggle href={href} width={width} label={t("widthLabel")} labels={{ 58: t("width58"), 80: t("width80") }} />
      <div className="overflow-x-auto print:overflow-visible">
        <Receipt data={data} width={width} id={RECEIPT_ID} className="mx-0" />
      </div>
      {payment.reference ? (
        <p className="text-sm text-muted-foreground print:hidden">{t("reference", { ref: payment.reference })}</p>
      ) : null}
      <div className="print:hidden">
        <PrintReceiptButton targetId={RECEIPT_ID} label={t("print")} />
      </div>
    </div>
  );
}
