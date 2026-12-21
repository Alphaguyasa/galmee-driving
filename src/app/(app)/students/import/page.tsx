import Link from "next/link";
import { redirect } from "next/navigation";
import { getTranslations } from "next-intl/server";
import { ArrowLeft } from "lucide-react";
import { StudentImport } from "@/components/driving/student-import";
import { addisDay } from "@/lib/addis-time";
import { listCourses } from "@/server/dal/driving";
import { getSession } from "@/server/dal/session";

/** The import action runs on this page; a 300-row file needs more than the default time. */
export const maxDuration = 60;

export default async function ImportStudentsPage() {
  const [{ profile }, courses, t] = await Promise.all([getSession(), listCourses(), getTranslations("studentImport")]);
  const active = courses.filter((c) => c.active);
  if (profile.role === "staff" || active.length === 0) redirect("/students/new");

  return (
    <div className="grid max-w-xl gap-4">
      <Link href="/students/new" className="flex h-12 items-center gap-2 justify-self-start text-sm text-primary">
        <ArrowLeft className="size-4" aria-hidden />
        {t("back")}
      </Link>
      <div className="grid gap-1">
        <h1 className="text-[1.5625rem] leading-tight font-bold">{t("title")}</h1>
        <p className="text-sm text-muted-foreground">{t("intro")}</p>
      </div>
      <StudentImport courses={active.map((c) => ({ id: c.id, name: c.name, fee: Number(c.fee) }))} today={addisDay()} />
    </div>
  );
}
