import Link from "next/link";
import {
  ArrowRight,
  CalendarCheck,
  CheckCircle2,
  Circle,
  ExternalLink,
  Eye,
  Images,
  MessageSquare,
  PenSquare,
  PlayCircle,
  CalendarX,
  Send,
  Sparkles,
  Store,
  Target,
  UserPen,
  Users,
  Wallet,
  type LucideIcon,
} from "lucide-react";
import { requireTalent } from "@/lib/auth/talent";
import { db } from "@/lib/db";
import { plural, t } from "@/lib/i18n";
import { formatDate, formatMoney } from "@/lib/format";
import { cn } from "@/lib/utils";
import { profileCompleteness } from "@/server/services/profile-completeness";
import { findGigsForTalent } from "@/server/matching/gig-finder";
import { unreadConversationCount } from "@/server/services/messaging";
import { PageHeader, StatStrip } from "@/components/shared";
import { StatusBadge } from "@/components/shared/status-badge";
import { Badge, Card } from "@/components/ui/primitives";
import { Button } from "@/components/ui/button";

/** Task-first artist panel: what needs attention, AI matches, setup steps, compact stats, AI tools. */
export default async function ArtistPanelPage() {
  const { profile, user } = await requireTalent("/app/talent");
  const [newRequests, awaitingClient, advancedApps, unread, followers, activeApps, completeness, matches, earnings, publishedServices] = await Promise.all([
    db.booking.count({ where: { talentProfileId: profile.id, status: { in: ["REQUESTED", "NEGOTIATING"] } } }),
    db.booking.count({ where: { talentProfileId: profile.id, status: "AWAITING_CONFIRMATION" } }),
    db.application.count({ where: { talentProfileId: profile.id, status: { in: ["SHORTLISTED", "NEGOTIATION"] } } }),
    unreadConversationCount(user.id),
    db.follow.count({ where: { talentProfileId: profile.id } }),
    db.application.count({ where: { talentProfileId: profile.id, status: { in: ["SUBMITTED", "UNDER_REVIEW", "SHORTLISTED", "NEGOTIATION"] } } }),
    profileCompleteness(profile.id),
    findGigsForTalent(profile.id, 3),
    db.payment.aggregate({ where: { status: "SUCCEEDED", booking: { talentProfileId: profile.id } }, _sum: { payoutMinor: true } }),
    db.service.count({ where: { talentProfileId: profile.id, status: "PUBLISHED" } }),
  ]);
  const now = new Date();
  const [upcomingBookings, upcomingBlocks] = await Promise.all([
    db.booking.findMany({
      where: { talentProfileId: profile.id, status: { in: ["CONFIRMED", "AWAITING_PAYMENT", "AWAITING_CONFIRMATION"] }, eventDate: { gte: now } },
      orderBy: { eventDate: "asc" },
      take: 3,
      select: { id: true, eventDate: true, status: true, city: true, client: { select: { name: true } }, service: { select: { title: true } } },
    }),
    db.availabilityPeriod.findMany({ where: { talentProfileId: profile.id, endDate: { gte: now } }, orderBy: { startDate: "asc" }, take: 2 }),
  ]);
  const gigs = await db.opportunity.findMany({ where: { id: { in: matches.map((m) => m.opportunityId) } }, select: { id: true, title: true, city: true } });

  const todo: { href: string; label: string; icon: LucideIcon; tone: string }[] = [
    newRequests > 0 && { href: "/app/talent/bookings", label: plural(newRequests, t.artistPanel.newRequests), icon: CalendarCheck, tone: "text-coral-500" },
    awaitingClient > 0 && { href: "/app/talent/bookings", label: plural(awaitingClient, t.artistPanel.awaitingClient), icon: CalendarCheck, tone: "text-warning-600" },
    advancedApps > 0 && { href: "/app/talent/applications", label: plural(advancedApps, t.artistPanel.applicationUpdates), icon: Send, tone: "text-brand-600" },
    unread > 0 && { href: "/app/messages", label: plural(unread, t.artistPanel.unreadMessages), icon: MessageSquare, tone: "text-info-600" },
  ].filter((v): v is { href: string; label: string; icon: LucideIcon; tone: string } => !!v);

  const missing = new Set(completeness.missing);
  const steps = [
    { label: t.artistPanel.setupSteps.activate, done: true, href: "/app/talent/profile" },
    { label: t.artistPanel.setupSteps.describe, done: !missing.has("headline") && !missing.has("bio") && !missing.has("categories"), href: "/app/talent/profile" },
    { label: t.artistPanel.setupSteps.portfolio, done: !missing.has("portfolio"), href: "/app/talent/portfolio" },
    { label: t.artistPanel.setupSteps.service, done: publishedServices > 0, href: "/app/talent/services/new" },
    { label: t.artistPanel.setupSteps.publish, done: profile.isPublished, href: "/app/talent/profile" },
  ];
  const setupDone = steps.every((s) => s.done);

  const tools: { href: string; title: string; body: string; icon: LucideIcon }[] = [
    { href: "/app/talent/profile", ...t.artistPanel.tools.profile, icon: UserPen },
    { href: "/app/talent/posts", ...t.artistPanel.tools.post, icon: PenSquare },
    { href: "/app/talent/services/new", ...t.artistPanel.tools.service, icon: Store },
    { href: "/app/talent/portfolio", ...t.artistPanel.tools.portfolio, icon: Images },
    { href: "/app/talent/showcase", ...t.artistPanel.tools.showcase, icon: PlayCircle },
    { href: "/app/talent/opportunities", ...t.artistPanel.tools.gigs, icon: Target },
    { href: "/app/talent/ai-studio", ...t.artistPanel.tools.studio, icon: Sparkles },
  ];

  return (
    <div className="space-y-6">
      <PageHeader
        title={t.artistPanel.title}
        subtitle={t.artistPanel.subtitle}
        actions={
          <Button asChild variant="secondary">
            <Link href={`/talent/${profile.slug}`}>
              <ExternalLink /> {t.nav.publicProfile}
            </Link>
          </Button>
        }
      />

      <StatStrip
        items={[
          { label: t.dashboard.stats.followers, value: followers, icon: Users },
          { label: t.artistPanel.views, value: profile.profileViews, icon: Eye },
          { label: t.dashboard.stats.activeApplications, value: activeApps, icon: Send, href: "/app/talent/applications" },
          { label: t.payments.earnings, value: formatMoney(earnings._sum.payoutMinor ?? 0), icon: Wallet, hint: t.artistPanel.simulated },
        ]}
      />

      {!setupDone && (
        <Card className="p-5">
          <div className="mb-3 flex items-center justify-between">
            <p className="font-extrabold">{t.artistPanel.setup}</p>
            <span className="text-sm font-bold text-brand-700">{completeness.percent}%</span>
          </div>
          <ol className="grid gap-2 sm:grid-cols-2 lg:grid-cols-5">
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

      <div className="grid grid-cols-1 gap-6 xl:grid-cols-2">
        <div className="min-w-0 space-y-6">
          <Card className="p-5">
            <p className="mb-3 font-extrabold">{t.artistPanel.todo}</p>
            {todo.length ? (
              <ul className="space-y-2">
                {todo.map((item) => (
                  <li key={item.label}>
                    <Link href={item.href} className="flex items-center gap-3 rounded-xl border border-line p-3 hover:border-brand-200 hover:bg-brand-50/40">
                      <item.icon className={cn("size-5 shrink-0", item.tone)} />
                      <span className="min-w-0 flex-1 text-sm font-semibold">{item.label}</span>
                      <ArrowRight className="size-4 shrink-0 text-ink-faint" />
                    </Link>
                  </li>
                ))}
              </ul>
            ) : (
              <p className="flex items-center gap-2 text-sm text-ink-muted">
                <CheckCircle2 className="size-4 text-success-600" /> {t.artistPanel.allClear}
              </p>
            )}
          </Card>

          <Card className="p-5">
            <div className="mb-3 flex items-center justify-between gap-2">
              <p className="font-extrabold">{t.artistPanel.agenda}</p>
              <Link href="/app/talent/availability" className="text-xs font-semibold text-brand-700 hover:underline">
                {t.artistPanel.openCalendar}
              </Link>
            </div>
            {upcomingBookings.length || upcomingBlocks.length ? (
              <ul className="divide-y divide-line">
                {upcomingBookings.map((b) => (
                  <li key={b.id}>
                    <Link href={`/app/bookings/${b.id}`} className="flex items-center gap-3 py-2.5 hover:opacity-80">
                      <CalendarCheck className="size-4 shrink-0 text-success-600" />
                      <span className="min-w-0 flex-1">
                        <span className="block truncate text-sm font-semibold">{b.service?.title ?? b.client.name}</span>
                        <span className="text-xs text-ink-muted">{b.eventDate ? formatDate(b.eventDate) : ""}{b.city ? ` · ${b.city}` : ""}</span>
                      </span>
                      <StatusBadge kind="booking" status={b.status} />
                    </Link>
                  </li>
                ))}
                {upcomingBlocks.map((p) => (
                  <li key={p.id} className="flex items-center gap-3 py-2.5">
                    <CalendarX className="size-4 shrink-0 text-coral-500" />
                    <span className="min-w-0 flex-1">
                      <span className="block truncate text-sm font-semibold">{t.artistPanel.blocked}</span>
                      <span className="text-xs text-ink-muted">
                        {formatDate(new Date(`${p.startDate.toISOString().slice(0, 10)}T12:00:00Z`))} - {formatDate(new Date(`${p.endDate.toISOString().slice(0, 10)}T12:00:00Z`))}
                      </span>
                    </span>
                  </li>
                ))}
              </ul>
            ) : (
              <p className="text-sm text-ink-muted">{t.artistPanel.agendaEmpty}</p>
            )}
          </Card>
        </div>

        <Card className="min-w-0 overflow-hidden border-brand-200 p-0">
          <div className="bg-gradient-to-br from-brand-600 via-brand-500 to-coral-500 p-5 text-white">
            <p className="flex items-center gap-1.5 text-lg font-extrabold">
              <Sparkles className="size-5" /> {t.artistPanel.aiHub}
            </p>
            <p className="text-sm text-white/85">{t.artistPanel.aiHubBody}</p>
          </div>
          <div className="p-5">
            <div className="mb-2 flex items-center justify-between gap-2">
              <p className="text-sm font-extrabold">{t.artistPanel.aiMatches}</p>
              <Link href="/app/talent/opportunities" className="text-xs font-semibold text-brand-700 hover:underline">
                {t.common.seeAll}
              </Link>
            </div>
            {matches.length ? (
              <ul className="space-y-2">
                {matches.map((m) => {
                  const o = gigs.find((g) => g.id === m.opportunityId);
                  if (!o) return null;
                  return (
                    <li key={m.opportunityId}>
                      <Link href={`/opportunities/${o.id}`} className="flex items-center gap-3 rounded-xl border border-line p-3 hover:border-brand-200 hover:bg-brand-50/40">
                        <span className="min-w-0 flex-1">
                          <span className="block truncate text-sm font-semibold">{o.title}</span>
                          <span className="block truncate text-xs text-ink-muted">{m.reasons[0] ?? o.city}</span>
                        </span>
                        <Badge tone="brand">{m.score}%</Badge>
                      </Link>
                    </li>
                  );
                })}
              </ul>
            ) : (
              <p className="text-sm text-ink-muted">{t.gigFinder.empty}</p>
            )}
            <p className="mt-5 mb-2 text-sm font-extrabold">{t.artistPanel.aiTools}</p>
            <ul className="grid grid-cols-1 gap-1 sm:grid-cols-2">
              {tools.map((tool) => (
                <li key={tool.href + tool.title}>
                  <Link href={tool.href} className="group flex items-start gap-3 rounded-xl p-2.5 transition-colors hover:bg-brand-50">
                    <span className="flex size-8 shrink-0 items-center justify-center rounded-lg bg-brand-50 text-brand-600 group-hover:bg-brand-600 group-hover:text-white">
                      <tool.icon className="size-4" />
                    </span>
                    <span className="min-w-0">
                      <span className="block text-sm font-bold text-ink">{tool.title}</span>
                      <span className="block text-xs text-ink-muted">{tool.body}</span>
                    </span>
                  </Link>
                </li>
              ))}
            </ul>
          </div>
        </Card>
      </div>
    </div>
  );
}
