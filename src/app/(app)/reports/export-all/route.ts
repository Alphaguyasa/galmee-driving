import { getLocale, getTranslations } from "next-intl/server";
import { addisDay } from "@/lib/addis-time";
import { cashMoveSheet } from "@/lib/galmee/cash-moves";
import { tenantExportSheets } from "@/lib/tenant-export";
import { buildXlsx } from "@/lib/xlsx";
import { listCashMoves } from "@/server/dal/cash-moves";
import { EXPORT_ROW_CAP, exportTenantData } from "@/server/dal/export";

/** Every record of this driving school as one Excel workbook. Owner only (checked in the DAL). */
export async function GET() {
  const [result, t] = await Promise.all([exportTenantData(), getTranslations("export")]);
  if (!result.ok) {
    return new Response(t("error"), {
      status: result.code === "forbidden" ? 403 : 503,
      headers: { "Content-Type": "text/plain; charset=utf-8", "Cache-Control": "private, no-store" },
    });
  }

  const sheets = tenantExportSheets(result.data, (key, values) => t(key, values), new Date().toISOString(), EXPORT_ROW_CAP);
  const moves = cashMoveSheet(await listCashMoves("2020-01-01", addisDay()), await getLocale());
  const file = buildXlsx([...sheets, moves]);

  return new Response(file.buffer as ArrayBuffer, {
    headers: {
      "Content-Type": "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
      "Content-Disposition": `attachment; filename="galmee-driving-all-data-${addisDay()}.xlsx"`,
      "Cache-Control": "private, no-store",
      "X-Content-Type-Options": "nosniff",
    },
  });
}
