import Link from "next/link";
import { CalendarCheck } from "lucide-react";
import { requireTalent } from "@/lib/auth/talent";
import { db } from "@/lib/db";
import { t } from "@/lib/i18n";
import { formatDate } from "@/lib/format";
import { PageHeader } from "@/components/shared";
import { Card } from "@/components/ui/primitives";
import { StatusBadge } from "@/components/shared/status-badge";
import { AvailabilityManager } from "@/features/talent/availability-manager";

export default async function AvailabilityPage() {
  const { profile } = await requireTalent("/app/talent/availability");
  const now = new Date();
  const [periods, bookings] = await Promise.all([
    db.availabilityPeriod.findMany({ where: { talentProfileId: profile.id, endDate: { gte: now } }, orderBy: { startDate: "asc" } }),
    db.booking.findMany({
      where: { talentProfileId: profile.id, status: { in: ["CONFIRMED", "AWAITING_PAYMENT", "AWAITING_CONFIRMATION", "IN_PROGRESS"] }, eventDate: { gte: now } },
      orderBy: { eventDate: "asc" },
      include: { client: { select: { name: true } }, organization: { select: { name: true } } },
    }),
  ]);
  return (
    <div className="space-y-8">
      <PageHeader title={t.availability.title} subtitle={t.availability.subtitle} />
      <AvailabilityManager periods={periods} bookings={bookings.filter((b) => b.eventDate).map((b) => ({ date: b.eventDate!.toISOString().slice(0, 10) }))} />
      <section>
        <h2 className="mb-3 text-lg font-extrabold">{t.availability.upcomingBookings}</h2>
        {bookings.length ? (
          <Card className="divide-y divide-line">
            {bookings.map((b) => (
              <Link key={b.id} href={`/app/bookings/${b.id}`} className="flex items-center gap-3 p-4 hover:bg-muted/60">
                <CalendarCheck className="size-5 text-success-600" />
                <span className="min-w-0 flex-1">
                  <span className="block font-semibold">{formatDate(b.eventDate)}</span>
                  <span className="block truncate text-sm text-ink-muted">{b.organization?.name ?? b.client.name}</span>
                </span>
                <StatusBadge kind="booking" status={b.status} />
              </Link>
            ))}
          </Card>
        ) : (
          <p className="text-sm text-ink-muted">{t.availability.noBookings}</p>
        )}
      </section>
    </div>
  );
}
