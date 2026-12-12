import Link from "next/link";
import {
  Building2,
  ArrowRight,
  Briefcase,
  CalendarCheck,
  CalendarDays,
  CalendarPlus,
  CheckCircle2,
  Circle,
  ExternalLink,
  ListMusic,
  Scale,
  Search,
  Sparkles,
  Users,
  type LucideIcon,
} from "lucide-react";
import { requireOrgMember } from "@/lib/auth/org";
import { db } from "@/lib/db";
import { labels, plural, t } from "@/lib/i18n";
import { formatDate, formatRelative } from "@/lib/format";
import { cn } from "@/lib/utils";
import { PageHeader, SectionHeader, StatStrip } from "@/components/shared";
import { StatusBadge } from "@/components/shared/status-badge";
import { Avatar, Badge, Card } from "@/components/ui/primitives";
import { Button } from "@/components/ui/button";

/** Organization workspace home: an action centre for recruitment, events and collaborations. */
export default async function OrgOverviewPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const { organization, membership } = await requireOrgMember(id);
  const now = new Date();
  const [openOpps, totalApplicants, newApplicants, eventsCount, activeBookings, pendingBookings, licenseActions, members, recentApps, upcomingEvents, activeGigs] =
    await Promise.all([
      db.opportunity.count({ where: { organizationId: id, status: "PUBLISHED" } }),
      db.application.count({ where: { opportunity: { organizationId: id } } }),
      db.application.count({ where: { opportunity: { organizationId: id }, status: "SUBMITTED" } }),
      db.event.count({ where: { organizationId: id } }),
      db.booking.count({ where: { organizationId: id, status: { in: ["REQUESTED", "NEGOTIATING", "AWAITING_CONFIRMATION", "AWAITING_PAYMENT", "CONFIRMED"] } } }),
      db.booking.count({ where: { organizationId: id, status: { in: ["AWAITING_CONFIRMATION", "AWAITING_PAYMENT"] } } }),
      db.licenseRequest.count({ where: { organizationId: id, OR: [{ status: "COUNTER_PROPOSED" }, { licenseStatus: { in: ["AWAITING_VERIFICATION", "READY_FOR_ACTIVATION"] } }] } }),
      db.organizationMember.count({ where: { organizationId: id } }),
      db.application.findMany({
        where: { opportunity: { organizationId: id } },
        orderBy: { submittedAt: "desc" },
        take: 5,
        include: { talentProfile: { select: { displayName: true, avatarUrl: true } }, opportunity: { select: { id: true, title: true } } },
      }),
      db.event.findMany({ where: { organizationId: id, OR: [{ startDate: null }, { startDate: { gte: now } }] }, orderBy: { startDate: "asc" }, take: 3 }),
      db.opportunity.findMany({
        where: { organizationId: id, status: "PUBLISHED" },
        orderBy: { createdAt: "desc" },
        take: 4,
        include: { _count: { select: { applications: true } } },
      }),
    ]);
  const base = `/app/organizations/${id}`;
  const org = `?org=${id}`;

  const attention: { href: string; label: string; icon: LucideIcon }[] = [
    newApplicants > 0 && { href: `${base}/opportunities`, label: plural(newApplicants, t.orgPanel.newApplicants), icon: Users },
    pendingBookings > 0 && { href: `${base}/bookings`, label: plural(pendingBookings, t.orgPanel.pendingBookings), icon: CalendarCheck },
    licenseActions > 0 && { href: `${base}/licenses`, label: plural(licenseActions, t.orgPanel.licenseActions), icon: Scale },
  ].filter((v): v is { href: string; label: string; icon: LucideIcon } => !!v);

  const quick: { href: string; label: string; icon: LucideIcon; ai?: boolean }[] = [
    { href: `/app/opportunities/new${org}`, label: t.orgPanel.postGigAI, icon: Briefcase, ai: true },
    { href: `/app/discover${org}&ai=1`, label: t.orgPanel.findArtistsAI, icon: Search, ai: true },
    { href: `${base}/events`, label: t.orgPanel.lineup, icon: ListMusic, ai: true },
    { href: `${base}/events`, label: t.orgPanel.createEvent, icon: CalendarPlus },
  ];

  const steps = [
    { label: t.orgPanel.steps.event, done: eventsCount > 0, href: `${base}/events` },
    { label: t.orgPanel.steps.gig, done: openOpps > 0, href: `/app/opportunities/new${org}` },
    { label: t.orgPanel.steps.discover, done: totalApplicants > 0, href: `/app/discover${org}` },
    { label: t.orgPanel.steps.team, done: members > 1, href: `${base}/team` },
  ];
  const showSteps = steps.some((s) => !s.done);

  return (
    <div className="space-y-6">
      <PageHeader
        title={organization.name}
        subtitle={t.dashboard.orgSubtitle}
        eyebrow={
          <div className="flex gap-2">
            <Badge tone="brand">{labels.organizationType[organization.type]}</Badge>
            <Badge tone="outline">{labels.organizationRole[membership.role]}</Badge>
          </div>
        }
        actions={
          <>
            <Button asChild variant="ghost">
              <Link href={`/organizations/${organization.slug}`}>
                <ExternalLink /> {t.organizations.publicPage}
              </Link>
            </Button>
            <Button asChild variant="secondary">
              <Link href={`${base}/profile`}>
                <Building2 /> {t.orgProfile.edit}
              </Link>
            </Button>
          </>
        }
      />

      <StatStrip
        items={[
          { label: t.dashboard.stats.openOpportunities, value: openOpps, icon: Briefcase, href: `${base}/opportunities` },
          { label: t.dashboard.stats.totalApplicants, value: totalApplicants, icon: Users, hint: `${newApplicants} ${t.dashboard.stats.newApplicants.toLowerCase()}` },
          { label: t.dashboard.stats.events, value: eventsCount, icon: CalendarDays, href: `${base}/events` },
          { label: t.dashboard.stats.bookings, value: activeBookings, icon: CalendarCheck, href: `${base}/bookings` },
        ]}
      />

      <div className="grid grid-cols-1 items-start gap-6 xl:grid-cols-[minmax(0,1fr)_380px]">
        <Card className="p-5">
          <p className="mb-3 font-extrabold">{t.orgPanel.attention}</p>
          {attention.length ? (
            <ul className="space-y-2">
              {attention.map((a) => (
                <li key={a.label}>
                  <Link href={a.href} className="flex items-center gap-3 rounded-xl border border-line p-3 hover:border-brand-200 hover:bg-brand-50/40">
                    <a.icon className="size-5 shrink-0 text-coral-500" />
                    <span className="flex-1 text-sm font-semibold">{a.label}</span>
                    <ArrowRight className="size-4 text-ink-faint" />
                  </Link>
                </li>
              ))}
            </ul>
          ) : (
            <p className="flex items-center gap-2 text-sm text-ink-muted">
              <CheckCircle2 className="size-4 text-success-600" /> {t.orgPanel.allClear}
            </p>
          )}
        </Card>
        <Card className="p-5">
          <p className="mb-3 font-extrabold">{t.orgPanel.quickActions}</p>
          <div className="grid grid-cols-1 gap-2 sm:grid-cols-2 xl:grid-cols-1">
            {quick.map((q) => (
              <Link
                key={q.label}
                href={q.href}
                className={cn(
                  "flex items-center gap-2.5 rounded-xl border p-3 text-sm font-semibold transition-colors",
                  q.ai ? "border-brand-200 bg-gradient-to-r from-brand-50 to-surface text-brand-800 hover:border-brand-300" : "border-line hover:bg-muted",
                )}
              >
                <q.icon className="size-4 shrink-0" /> <span className="flex-1">{q.label}</span>
                {q.ai && <Sparkles className="size-3.5 text-brand-500" aria-hidden />}
              </Link>
            ))}
          </div>
        </Card>
      </div>

      {showSteps && (
        <Card className="p-5">
          <p className="mb-3 font-extrabold">{t.orgPanel.firstSteps}</p>
          <ol className="grid gap-2 sm:grid-cols-2 lg:grid-cols-4">
            {steps.map((s, i) => (
              <li key={s.label}>
                <Link
                  href={s.href}
                  className={cn("flex h-full items-start gap-2 rounded-xl border p-3 text-sm", s.done ? "border-success-600/20 bg-success-50 text-success-600" : "border-line hover:border-brand-200")}
                >
                  {s.done ? <CheckCircle2 className="mt-0.5 size-4 shrink-0" /> : <Circle className="mt-0.5 size-4 shrink-0 text-ink-faint" />}
                  <span className={cn("font-semibold", !s.done && "text-ink-soft")}>
                    {i + 1}. {s.label}
                  </span>
                </Link>
              </li>
            ))}
          </ol>
        </Card>
      )}


      <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
        <Card className="p-5 lg:col-span-2">
          <SectionHeader size="md" title={t.dashboard.recentApplications} href={`${base}/opportunities`} />
          {recentApps.length ? (
            <ul className="divide-y divide-line">
              {recentApps.map((a) => (
                <li key={a.id}>
                  <Link href={`/app/opportunities/${a.opportunity.id}/applicants${org}`} className="flex items-center gap-3 py-3 hover:opacity-80">
                    <Avatar src={a.talentProfile.avatarUrl} name={a.talentProfile.displayName} size="sm" />
                    <span className="min-w-0 flex-1">
                      <span className="block truncate text-sm font-semibold">{a.talentProfile.displayName}</span>
                      <span className="block truncate text-xs text-ink-muted">
                        {a.opportunity.title} · {formatRelative(a.submittedAt)}
                      </span>
                    </span>
                    <StatusBadge kind="application" status={a.status} />
                  </Link>
                </li>
              ))}
            </ul>
          ) : (
            <p className="text-sm text-ink-muted">{t.applications.applicantsEmpty}</p>
          )}
        </Card>
        <Card className="divide-y divide-line p-0">
          <div className="p-5">
            <SectionHeader size="md" title={t.orgPanel.upcomingEvents} href={`${base}/events`} />
            {upcomingEvents.length ? (
              <ul className="space-y-2">
                {upcomingEvents.map((e) => (
                  <li key={e.id}>
                    <Link href={`${base}/events/${e.id}`} className="flex items-center gap-2.5 rounded-lg p-2 hover:bg-muted">
                      <CalendarDays className="size-4 shrink-0 text-brand-600" />
                      <span className="min-w-0">
                        <span className="block truncate text-sm font-semibold">{e.name}</span>
                        <span className="block text-xs text-ink-muted">{formatDate(e.startDate)}</span>
                      </span>
                    </Link>
                  </li>
                ))}
              </ul>
            ) : (
              <p className="text-sm text-ink-muted">{t.orgPanel.noEvents}</p>
            )}
          </div>
          <div className="p-5">
            <SectionHeader size="md" title={t.orgPanel.activeGigs} href={`${base}/opportunities`} />
            {activeGigs.length ? (
              <ul className="space-y-2">
                {activeGigs.map((o) => (
                  <li key={o.id}>
                    <Link href={`/app/opportunities/${o.id}/applicants${org}`} className="flex items-center justify-between gap-2 rounded-lg p-2 hover:bg-muted">
                      <span className="min-w-0 truncate text-sm font-semibold">{o.title}</span>
                      <Badge tone="neutral">{plural(o._count.applications, t.opportunities.applicationsCount)}</Badge>
                    </Link>
                  </li>
                ))}
              </ul>
            ) : (
              <p className="text-sm text-ink-muted">{t.opportunities.manageEmpty}</p>
            )}
          </div>
        </Card>
      </div>
    </div>
  );
}
