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
import { formatMoney } from "@/lib/format";
import { cn } from "@/lib/utils";
import { profileCompleteness } from "@/server/services/profile-completeness";
import { findGigsForTalent } from "@/server/matching/gig-finder";
import { unreadConversationCount } from "@/server/services/messaging";
import { PageHeader, StatCard } from "@/components/shared";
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
    { href: "/app/talent/opportunities", ...t.artistPanel.tools.gigs, icon: Target },
    { href: "/app/talent/ai-studio", ...t.artistPanel.tools.studio, icon: Sparkles },
  ];

  return (
    <div className="space-y-6">
      <PageHeader
        title={t.artistPanel.title}
        subtitle={t.artistPanel.subtitle}
        eyebrow={profile.isPublished ? <Badge tone="success">{t.profileEditor.published}</Badge> : <Badge tone="warning">{t.profileEditor.unpublished}</Badge>}
        actions={
          <Button asChild variant="secondary">
            <Link href={`/talent/${profile.slug}`}>
              <ExternalLink /> {t.nav.publicProfile}
            </Link>
          </Button>
        }
      />

      <div className="grid grid-cols-1 gap-6 xl:grid-cols-2">
        <Card className="p-5">
          <p className="mb-3 font-extrabold">{t.artistPanel.todo}</p>
          {todo.length ? (
            <ul className="space-y-2">
              {todo.map((item) => (
                <li key={item.label}>
                  <Link href={item.href} className="flex items-center gap-3 rounded-xl border border-line p-3 hover:border-brand-200 hover:bg-brand-50/40">
                    <item.icon className={cn("size-5 shrink-0", item.tone)} />
                    <span className="flex-1 text-sm font-semibold">{item.label}</span>
                    <ArrowRight className="size-4 text-ink-faint" />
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
          <div className="mb-3 flex items-center justify-between">
            <p className="flex items-center gap-1.5 font-extrabold">
              <Sparkles className="size-4 text-brand-600" /> {t.artistPanel.aiMatches}
            </p>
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
        </Card>
      </div>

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

      <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
        <StatCard label={t.dashboard.stats.followers} value={followers} icon={Users} />
        <StatCard label={t.artistPanel.views} value={profile.profileViews} icon={Eye} />
        <StatCard label={t.dashboard.stats.activeApplications} value={activeApps} icon={Send} href="/app/talent/applications" />
        <StatCard label={t.payments.earnings} value={formatMoney(earnings._sum.payoutMinor ?? 0)} icon={Wallet} hint={t.payments.earningsHint} />
      </div>

      <section>
        <p className="mb-3 flex items-center gap-1.5 font-extrabold">
          <Sparkles className="size-4 text-brand-600" /> {t.artistPanel.aiTools}
        </p>
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {tools.map((tool) => (
            <Link
              key={tool.href + tool.title}
              href={tool.href}
              className="group flex items-start gap-3 rounded-card border border-brand-100 bg-gradient-to-br from-brand-50/70 to-surface p-4 transition-shadow hover:shadow-lift"
            >
              <span className="flex size-10 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br from-brand-600 to-coral-500 text-white">
                <tool.icon className="size-5" />
              </span>
              <span>
                <span className="block font-bold text-ink group-hover:text-brand-700">{tool.title}</span>
                <span className="block text-sm text-ink-muted">{tool.body}</span>
              </span>
            </Link>
          ))}
        </div>
      </section>
    </div>
  );
}
