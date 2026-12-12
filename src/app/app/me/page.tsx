import Link from "next/link";
import {
  ArrowRight,
  Bell,
  Briefcase,
  Building2,
  CalendarCheck,
  Camera,
  ExternalLink,
  Heart,
  LayoutDashboard,
  MessageSquare,
  Plus,
  Scale,
  Settings,
  Sparkles,
  type LucideIcon,
} from "lucide-react";
import { requireUser } from "@/lib/auth/session";
import { db } from "@/lib/db";
import { fmt, labels, t } from "@/lib/i18n";
import { formatDate } from "@/lib/format";
import { unreadConversationCount } from "@/server/services/messaging";
import { SectionHeader } from "@/components/shared";
import { StatusBadge } from "@/components/shared/status-badge";
import { Avatar, Badge, Card } from "@/components/ui/primitives";
import { Button } from "@/components/ui/button";

/** Private „Eu” hub: the individual's account overview (no public fan profile). */
export default async function MeHubPage() {
  const user = await requireUser("/app/me");
  const [favCount, activeBookings, myOpps, contentCount, licenseCount, unread, unreadNotifications, recentBookings] = await Promise.all([
    db.favorite.count({ where: { userId: user.id } }),
    db.booking.count({ where: { clientId: user.id, status: { in: ["REQUESTED", "NEGOTIATING", "AWAITING_CONFIRMATION", "AWAITING_PAYMENT", "CONFIRMED"] } } }),
    db.opportunity.count({ where: { createdById: user.id, organizationId: null, status: "PUBLISHED" } }),
    db.contentSubmission.count({ where: { contributorId: user.id } }),
    db.licenseRequest.count({ where: { recipientId: user.id } }),
    unreadConversationCount(user.id),
    db.notification.count({ where: { userId: user.id, readAt: null } }),
    db.booking.findMany({
      where: { clientId: user.id },
      orderBy: { updatedAt: "desc" },
      take: 4,
      include: { talentProfile: { select: { displayName: true, avatarUrl: true } } },
    }),
  ]);

  type Shortcut = { href: string; label: string; hint: string; icon: LucideIcon; badge?: string };
  const groups: { title: string; items: Shortcut[] }[] = [
    {
      title: t.me.groups.activity,
      items: [
        { href: "/app/bookings", label: t.nav.bookings, hint: t.me.bookingsHint, icon: CalendarCheck, badge: activeBookings ? fmt(t.me.activeCount, { count: activeBookings }) : undefined },
        { href: "/app/opportunities", label: t.nav.requests, hint: t.me.requestsHint, icon: Briefcase, badge: myOpps ? fmt(t.me.activeCount, { count: myOpps }) : undefined },
        { href: "/app/messages", label: t.nav.messages, hint: t.me.messagesHint, icon: MessageSquare, badge: unread ? String(unread) : undefined },
        { href: "/app/notifications", label: t.nav.notifications, hint: t.me.notificationsHint, icon: Bell, badge: unreadNotifications ? String(unreadNotifications) : undefined },
      ],
    },
    {
      title: t.me.groups.collections,
      items: [
        { href: "/app/favorites", label: t.nav.favorites, hint: t.me.favoritesHint, icon: Heart, badge: favCount ? fmt(t.me.savedCount, { count: favCount }) : undefined },
        { href: "/app/content", label: t.nav.myContent, hint: t.me.contentHint, icon: Camera, badge: contentCount ? String(contentCount) : undefined },
        { href: "/app/licenses", label: t.nav.licenses, hint: t.me.licensesHint, icon: Scale, badge: licenseCount ? String(licenseCount) : undefined },
        { href: "/app/settings", label: t.nav.settings, hint: t.me.settingsHint, icon: Settings },
      ],
    },
  ];

  return (
    <div className="mx-auto max-w-5xl space-y-6">
      <Card className="overflow-hidden p-0">
        <div className="h-2 bg-gradient-to-r from-coral-500/80 via-brand-500 to-brand-700" />
        <div className="flex flex-col gap-4 p-6 sm:flex-row sm:items-center">
          <Avatar src={user.talentProfile?.avatarUrl ?? user.image} name={user.name} size="lg" />
          <div className="min-w-0 flex-1">
            <p className="text-[11px] font-bold tracking-wider text-coral-500 uppercase">{user.talentProfile ? t.me.roleArtist : t.me.roleClient}</p>
            <h1 className="text-2xl font-extrabold tracking-tight">{user.name}</h1>
            <p className="text-sm text-ink-muted">{t.me.subtitle}</p>
          </div>
          <div className="flex flex-wrap gap-2">
            {user.talentProfile ? (
              <>
                <Button asChild variant="secondary">
                  <Link href={`/talent/${user.talentProfile.slug}`}>
                    <ExternalLink /> {t.nav.publicProfile}
                  </Link>
                </Button>
                <Button asChild>
                  <Link href="/app/talent">
                    <LayoutDashboard /> {t.artistPanel.title}
                  </Link>
                </Button>
              </>
            ) : (
              <Button asChild>
                <Link href="/app/talent/activate">
                  <Sparkles /> {t.nav.activateTalent}
                </Link>
              </Button>
            )}
          </div>
        </div>
      </Card>

      <div className="grid grid-cols-1 gap-6 md:grid-cols-2">
        {groups.map((g) => (
          <Card key={g.title} className="p-2">
            <p className="px-3 pt-3 pb-1 text-[11px] font-bold tracking-wider text-ink-faint uppercase">{g.title}</p>
            <ul>
              {g.items.map((s) => (
                <li key={s.href}>
                  <Link href={s.href} className="group flex items-center gap-3 rounded-xl p-3 transition-colors hover:bg-muted/70">
                    <span className="flex size-9 shrink-0 items-center justify-center rounded-xl bg-muted text-ink-soft group-hover:bg-brand-50 group-hover:text-brand-700">
                      <s.icon className="size-[18px]" />
                    </span>
                    <span className="min-w-0 flex-1">
                      <span className="block text-sm font-bold text-ink">{s.label}</span>
                      <span className="block truncate text-xs text-ink-muted">{s.hint}</span>
                    </span>
                    {s.badge && <Badge tone="brand">{s.badge}</Badge>}
                    <ArrowRight className="size-4 shrink-0 text-ink-faint" />
                  </Link>
                </li>
              ))}
            </ul>
          </Card>
        ))}
      </div>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        <Card className="p-5">
          <SectionHeader size="md" title={t.dashboard.recentRequests} href="/app/bookings" />
          {recentBookings.length ? (
            <ul className="divide-y divide-line">
              {recentBookings.map((b) => (
                <li key={b.id}>
                  <Link href={`/app/bookings/${b.id}`} className="flex items-center gap-3 py-3 hover:opacity-80">
                    <Avatar src={b.talentProfile.avatarUrl} name={b.talentProfile.displayName} size="sm" />
                    <span className="min-w-0 flex-1">
                      <span className="block truncate text-sm font-semibold">{b.talentProfile.displayName}</span>
                      <span className="text-xs text-ink-muted">{formatDate(b.eventDate ?? b.createdAt)}</span>
                    </span>
                    <StatusBadge kind="booking" status={b.status} />
                  </Link>
                </li>
              ))}
            </ul>
          ) : (
            <p className="text-sm text-ink-muted">{t.bookings.empty}</p>
          )}
        </Card>

        <Card className="p-5">
          <div className="mb-3 flex items-center justify-between gap-2">
            <p className="font-extrabold">{t.me.myOrgs}</p>
            <Button asChild size="sm" variant="ghost">
              <Link href="/app/organizations/new">
                <Plus /> {t.nav.createOrganization}
              </Link>
            </Button>
          </div>
          {user.memberships.length ? (
            <ul className="space-y-2">
              {user.memberships.map((m) => (
                <li key={m.organization.id}>
                  <Link href={`/app/organizations/${m.organization.id}`} className="flex items-center gap-3 rounded-xl border border-line p-3 hover:border-brand-200 hover:bg-brand-50/40">
                    <Avatar src={m.organization.logoUrl} name={m.organization.name} size="sm" />
                    <span className="min-w-0 flex-1">
                      <span className="block truncate text-sm font-semibold">{m.organization.name}</span>
                      <span className="block truncate text-xs text-ink-muted">
                        {labels.organizationType[m.organization.type]} · {labels.organizationRole[m.role]}
                      </span>
                    </span>
                    <span className="hidden text-xs font-semibold text-brand-700 sm:inline">{t.me.openDashboard}</span>
                    <ArrowRight className="size-4 text-ink-faint" />
                  </Link>
                </li>
              ))}
            </ul>
          ) : (
            <div className="flex items-start gap-3">
              <Building2 className="size-5 shrink-0 text-ink-soft" />
              <div>
                <p className="text-sm font-semibold">{t.dashboard.createOrg}</p>
                <p className="text-sm text-ink-muted">{t.dashboard.createOrgBody}</p>
              </div>
            </div>
          )}
        </Card>
      </div>

      {!user.talentProfile && (
        <Card className="flex flex-col items-start gap-3 border-brand-200 bg-gradient-to-br from-brand-50 to-surface p-6 sm:flex-row sm:items-center">
          <Sparkles className="size-6 shrink-0 text-brand-600" />
          <div className="flex-1">
            <p className="font-bold">{t.dashboard.becomeTalent}</p>
            <p className="text-sm text-ink-muted">{t.dashboard.becomeTalentBody}</p>
          </div>
          <Button asChild>
            <Link href="/app/talent/activate">{t.nav.activateTalent}</Link>
          </Button>
        </Card>
      )}
    </div>
  );
}
