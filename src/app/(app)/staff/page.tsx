import Link from "next/link";
import { notFound } from "next/navigation";
import { getLocale } from "next-intl/server";
import { ChevronRight, CreditCard } from "lucide-react";
import { StaffScreen } from "@/components/staff/staff-screen";
import { subscriptionStrings } from "@/lib/galmee/billing-payments";
import { staffStrings } from "@/lib/galmee/staff";
import { getSession } from "@/server/dal/session";
import { getStaffOverview } from "@/server/dal/staff";

/** Who works here: owners and managers invite staff and managers; the owner changes roles and switches people off. */
export default async function StaffPage() {
  const session = await getSession();
  if (session.profile.role !== "owner" && session.profile.role !== "manager") notFound();
  const [overview, locale] = await Promise.all([getStaffOverview(), getLocale()]);

  return (
    <div className="mx-auto grid w-full max-w-xl gap-8">
      {/* The shared staff list titles itself with an h2; the page's own title is for screen readers. */}
      <h1 className="sr-only">{staffStrings(locale).title}</h1>
      <StaffScreen
        lang={locale}
        business={session.tenant.name}
        myRole={session.profile.role}
        myUserId={session.userId}
        members={overview.members}
        invites={overview.invites}
      />
      <Link href="/subscription" className="flex min-h-12 items-center gap-3 rounded-md border bg-card px-4 py-3 font-semibold">
        <CreditCard className="size-5 text-muted-foreground" aria-hidden />
        <span className="flex-1">{subscriptionStrings(locale).title}</span>
        <ChevronRight className="size-5 text-muted-foreground" aria-hidden />
      </Link>
    </div>
  );
}
