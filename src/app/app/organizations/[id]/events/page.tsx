import Link from "next/link";
import { CalendarDays, MapPin, Users } from "lucide-react";
import { requireOrgMember } from "@/lib/auth/org";
import { db } from "@/lib/db";
import { labels, t } from "@/lib/i18n";
import { formatDate, formatMoney } from "@/lib/format";
import { EmptyState, MediaImage, PageHeader } from "@/components/shared";
import { Badge, Card } from "@/components/ui/primitives";
import { CreateEventDialog } from "@/features/events/create-event-form";

export default async function OrgEventsPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const { organization } = await requireOrgMember(id);
  const events = await db.event.findMany({
    where: { organizationId: id },
    orderBy: [{ startDate: "asc" }, { createdAt: "desc" }],
    include: { _count: { select: { opportunities: true, lineups: true } } },
  });
  return (
    <div>
      <PageHeader title={`${t.events.title} · ${organization.name}`} subtitle={t.events.subtitle} actions={<CreateEventDialog organizationId={id} />} />
      {events.length ? (
        <div className="grid gap-5 md:grid-cols-2">
          {events.map((e) => (
            <Link key={e.id} href={`/app/organizations/${id}/events/${e.id}`}>
              <Card className="overflow-hidden transition-shadow hover:shadow-lift">
                <MediaImage src={e.coverUrl} alt={e.name} aspect="aspect-[16/7]" />
                <div className="p-5">
                  <div className="flex flex-wrap gap-2">
                    <Badge tone={e.visibility === "PUBLIC" ? "success" : "neutral"}>{labels.visibility[e.visibility]}</Badge>
                    {e.eventType && <Badge tone="brand">{e.eventType}</Badge>}
                  </div>
                  <p className="mt-2 text-lg font-bold">{e.name}</p>
                  <div className="mt-2 flex flex-wrap gap-x-4 gap-y-1 text-sm text-ink-muted">
                    <span className="flex items-center gap-1">
                      <CalendarDays className="size-4" /> {formatDate(e.startDate)}
                    </span>
                    {e.city && (
                      <span className="flex items-center gap-1">
                        <MapPin className="size-4" /> {e.city}
                      </span>
                    )}
                    {e.audienceSize != null && (
                      <span className="flex items-center gap-1">
                        <Users className="size-4" /> {e.audienceSize}
                      </span>
                    )}
                  </div>
                  <p className="mt-2 text-sm font-semibold">{e.budgetMinor != null ? formatMoney(e.budgetMinor, e.currency) : "-"}</p>
                </div>
              </Card>
            </Link>
          ))}
        </div>
      ) : (
        <EmptyState icon={CalendarDays} title={t.events.empty} action={<CreateEventDialog organizationId={id} />} />
      )}
    </div>
  );
}
