import Link from "next/link";
import { notFound } from "next/navigation";
import { CalendarDays, MapPin, Plus, Users, Wallet } from "lucide-react";
import { requireOrgMember } from "@/lib/auth/org";
import { db } from "@/lib/db";
import { labels, t } from "@/lib/i18n";
import { formatDate, formatMoney, formatRelative, toMajor } from "@/lib/format";
import { computeLineupTotals, type CostKind } from "@/server/services/lineup-math";
import { PageHeader, SectionHeader } from "@/components/shared";
import { StatusBadge } from "@/components/shared/status-badge";
import { Avatar, Badge, Card } from "@/components/ui/primitives";
import { Button } from "@/components/ui/button";
import { LineupBuilder } from "@/features/events/lineup-builder";
import { ContentCollectionCard } from "@/features/content/content-collection-card";

export default async function EventDashboardPage({ params }: { params: Promise<{ id: string; eventId: string }> }) {
  const { id, eventId } = await params;
  const { organization } = await requireOrgMember(id);
  // Scoped by organization: events of other organizations are not reachable via URL changes.
  const event = await db.event.findFirst({
    where: { id: eventId, organizationId: id },
    include: {
      opportunities: { include: { _count: { select: { applications: true } } }, orderBy: { createdAt: "desc" } },
      lineups: {
        orderBy: { createdAt: "desc" },
        include: { items: { orderBy: { sortOrder: "asc" }, include: { talentProfile: { select: { displayName: true, avatarUrl: true, slug: true } } } } },
      },
    },
  });
  if (!event) notFound();
  const confirmed = await db.booking.findMany({
    where: { organizationId: id, status: { in: ["CONFIRMED", "COMPLETED"] }, application: { opportunity: { eventId } } },
    include: { offers: { where: { status: "ACCEPTED" } } },
  });
  const confirmedMinor = confirmed.reduce((s, b) => s + (b.offers[0]?.priceMinor ?? 0), 0);

  return (
    <div className="space-y-8">
      <PageHeader
        title={event.name}
        subtitle={event.description ?? undefined}
        eyebrow={
          <div className="flex gap-2">
            <Badge tone={event.visibility === "PUBLIC" ? "success" : "neutral"}>{labels.visibility[event.visibility]}</Badge>
            {event.eventType && <Badge tone="brand">{event.eventType}</Badge>}
          </div>
        }
        actions={
          <Button asChild variant="secondary">
            <Link href={`/app/opportunities/new?org=${id}&event=${event.id}`}>
              <Plus /> {t.opportunities.new}
            </Link>
          </Button>
        }
      />
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4 [&>*]:min-w-0">
        <Card className="flex items-center gap-3 p-4">
          <CalendarDays className="size-5 text-brand-600" />
          <span className="text-sm">
            {formatDate(event.startDate)}
            {event.endDate ? ` - ${formatDate(event.endDate)}` : ""}
          </span>
        </Card>
        <Card className="flex items-center gap-3 p-4">
          <MapPin className="size-5 text-brand-600" />
          <span className="text-sm">{[event.venue, event.city].filter(Boolean).join(", ") || "-"}</span>
        </Card>
        <Card className="flex items-center gap-3 p-4">
          <Users className="size-5 text-brand-600" />
          <span className="text-sm">{event.audienceSize ?? "-"}</span>
        </Card>
        <Card className="flex items-center gap-3 p-4">
          <Wallet className="size-5 text-brand-600" />
          <span className="text-sm">
            {event.budgetMinor != null ? formatMoney(event.budgetMinor, event.currency) : "-"}
            {confirmedMinor > 0 && <span className="block text-xs text-success-600">{t.lineup.costKinds.CONFIRMED}: {formatMoney(confirmedMinor)}</span>}
          </span>
        </Card>
      </div>

      <LineupBuilder eventId={event.id} organizationId={id} organizationName={organization.name} defaultBudgetRon={toMajor(event.budgetMinor) ?? null} />

      <ContentCollectionCard eventId={event.id} submissionCode={event.submissionCode} />

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2 [&>*]:min-w-0">
        <Card className="p-6">
          <SectionHeader size="md" title={t.events.openOpportunities} />
          {event.opportunities.length ? (
            <ul className="divide-y divide-line">
              {event.opportunities.map((o) => (
                <li key={o.id}>
                  <Link href={`/app/opportunities/${o.id}/applicants`} className="flex items-center justify-between gap-3 py-3 hover:opacity-80">
                    <span className="min-w-0 truncate text-sm font-semibold">{o.title}</span>
                    <span className="flex shrink-0 items-center gap-2">
                      <span className="text-xs text-ink-muted">{o._count.applications}</span>
                      <StatusBadge kind="opportunity" status={o.status} />
                    </span>
                  </Link>
                </li>
              ))}
            </ul>
          ) : (
            <p className="text-sm text-ink-muted">{t.opportunities.manageEmpty}</p>
          )}
        </Card>
        <Card className="p-6">
          <SectionHeader size="md" title={t.events.lineups} />
          {event.lineups.length ? (
            <div className="space-y-4">
              {event.lineups.map((l) => {
                const totals = computeLineupTotals(
                  l.items.map((i) => ({ filled: !!i.talentProfileId, costKind: i.costKind as CostKind, costMinor: i.estimatedCostMinor })),
                  l.budgetMinor,
                );
                return (
                  <div key={l.id} className="rounded-xl border border-line p-4">
                    <div className="flex items-center justify-between gap-2">
                      <p className="font-bold">{l.title}</p>
                      <span className="text-xs text-ink-muted">{formatRelative(l.createdAt)}</span>
                    </div>
                    <p className="mt-0.5 text-xs text-ink-muted">
                      {t.lineup.total}: {formatMoney(totals.knownMinor)}
                      {totals.unknownCount > 0 && ` · ${t.lineup.costKinds.UNKNOWN}: ${totals.unknownCount}`}
                    </p>
                    <div className="mt-3 flex flex-wrap gap-2">
                      {l.items.map((i) => (
                        <span key={i.id} className="inline-flex items-center gap-1.5 rounded-full bg-muted py-1 pr-3 pl-1 text-xs">
                          {i.talentProfile ? <Avatar src={i.talentProfile.avatarUrl} name={i.talentProfile.displayName} size="xs" /> : <span className="size-6" />}
                          <span className="font-semibold">{i.positionLabel}</span>
                          <span className="text-ink-muted">{i.talentProfile?.displayName ?? "-"}</span>
                        </span>
                      ))}
                    </div>
                  </div>
                );
              })}
            </div>
          ) : (
            <p className="text-sm text-ink-muted">{t.events.noLineups}</p>
          )}
        </Card>
      </div>
    </div>
  );
}
