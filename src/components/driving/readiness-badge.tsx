import { CheckCircle2, CircleAlert } from "lucide-react";
import { useTranslations } from "next-intl";
import { StatusBadge } from "@/components/galmee/status-badge";

/** "Ready" or "2 missing"; nothing when readiness is not known. */
export function ReadinessBadge({ missing }: { missing: number | null }) {
  const t = useTranslations("readiness");
  if (missing === null) return null;
  return missing === 0 ? <StatusBadge tone="ok" icon={CheckCircle2}>{t("ready")}</StatusBadge> : <StatusBadge tone="urgent" icon={CircleAlert}>{t("missing", { count: missing })}</StatusBadge>;
}
