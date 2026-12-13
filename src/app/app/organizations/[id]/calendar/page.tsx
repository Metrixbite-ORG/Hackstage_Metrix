import { requireOrgMember } from "@/lib/auth/org";
import { db } from "@/lib/db";
import { t } from "@/lib/i18n";
import { PageHeader } from "@/components/shared";
import { OrgCalendar, type AgendaEntry } from "@/features/organizations/org-calendar";

const day = (d: Date) => d.toISOString().slice(0, 10);

export default async function OrgCalendarPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const { organization } = await requireOrgMember(id);
  const since = new Date();
  since.setUTCDate(since.getUTCDate() - 120);
  const [events, bookings, gigs] = await Promise.all([
    db.event.findMany({ where: { organizationId: id, startDate: { not: null, gte: since } }, select: { id: true, name: true, startDate: true, endDate: true, city: true } }),
    db.booking.findMany({
      where: { organizationId: id, eventDate: { not: null, gte: since }, status: { in: ["CONFIRMED", "AWAITING_PAYMENT", "AWAITING_CONFIRMATION", "IN_PROGRESS", "COMPLETED"] } },
      select: { id: true, eventDate: true, city: true, talentProfile: { select: { displayName: true } } },
    }),
    db.opportunity.findMany({
      where: { organizationId: id, startDate: { not: null, gte: since }, status: { in: ["PUBLISHED", "PAUSED", "CLOSED"] } },
      select: { id: true, title: true, startDate: true, endDate: true, city: true },
    }),
  ]);
  const entries: AgendaEntry[] = [
    ...events.map((e) => ({ id: e.id, kind: "event" as const, title: e.name, subtitle: e.city ?? undefined, start: day(e.startDate!), end: day(e.endDate ?? e.startDate!), href: `/app/organizations/${id}/events/${e.id}` })),
    ...bookings.map((b) => ({ id: b.id, kind: "booking" as const, title: b.talentProfile.displayName, subtitle: b.city ?? undefined, start: day(b.eventDate!), end: day(b.eventDate!), href: `/app/bookings/${b.id}?org=${id}` })),
    ...gigs.map((g) => ({ id: g.id, kind: "gig" as const, title: g.title, subtitle: g.city ?? undefined, start: day(g.startDate!), end: day(g.endDate ?? g.startDate!), href: `/app/opportunities/${g.id}/applicants?org=${id}` })),
  ];
  return (
    <div>
      <PageHeader title={`${t.orgCalendar.title} · ${organization.name}`} subtitle={t.orgCalendar.subtitle} />
      <OrgCalendar entries={entries} />
    </div>
  );
}
