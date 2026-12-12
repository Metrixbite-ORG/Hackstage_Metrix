import Link from "next/link";
import { Briefcase, Building2, Camera, CalendarCheck, Heart, LayoutDashboard, MessageSquare, Sparkles, Sprout, UserCircle2 } from "lucide-react";
import type { CurrentUser } from "@/lib/auth/session";
import { db } from "@/lib/db";
import { plural, t } from "@/lib/i18n";
import { formatDate } from "@/lib/format";
import { cn } from "@/lib/utils";
import { mediaUrl } from "@/server/storage/urls";
import { getFeed, getLikedPostIds, serviceCardInclude, type FeedTab } from "@/server/services/content-queries";
import { EMERGING_MAX_YEARS, getFavoriteSets, getTaxonomy, listTalentCards, recommendedTalentsFor } from "@/server/services/talent-queries";
import { opportunityCardInclude, publicOpportunityWhere } from "@/server/services/opportunity-queries";
import { profileCompleteness } from "@/server/services/profile-completeness";
import { findGigsForTalent } from "@/server/matching/gig-finder";
import { Avatar, Badge, Card } from "@/components/ui/primitives";
import { Button } from "@/components/ui/button";
import { EmptyState } from "@/components/shared";
import { SearchBox } from "@/components/layout/header-bar";
import { TalentCard } from "@/features/talent/talent-card";
import { ServiceCard } from "@/features/services/service-card";
import { FollowButton } from "@/features/social/toggle-buttons";
import { PostComposer } from "@/features/posts/post-composer";
import { FeedList } from "./feed-list";
import { WelcomeCard } from "./welcome-card";

function RailTitle({ children, href, linkLabel }: { children: React.ReactNode; href?: string; linkLabel?: string }) {
  return (
    <div className="mb-3 flex items-center justify-between gap-2">
      <p className="min-w-0 text-sm font-extrabold text-ink">{children}</p>
      {href && (
        <Link href={href} className="shrink-0 text-xs font-semibold whitespace-nowrap text-brand-700 hover:underline">
          {linkLabel ?? t.common.seeAll}
        </Link>
      )}
    </div>
  );
}

/** Content-first home for fans and artists (and the public, read-only /explore). */
export async function FeedPage({ user, tab, showWelcome }: { user: CurrentUser | null; tab: FeedTab; showWelcome?: boolean }) {
  const effectiveTab: FeedTab = user ? tab : "recent";
  const talent = user?.talentProfile ?? null;

  const [feed, favs, taxonomy, emerging, recommended, services, completeness, gigMatches, upcoming, composerImages] = await Promise.all([
    getFeed({ userId: user?.id, tab: effectiveTab }),
    getFavoriteSets(user?.id),
    getTaxonomy(),
    listTalentCards({ OR: [{ experienceYears: null }, { experienceYears: { lte: EMERGING_MAX_YEARS } }], ...(user ? { userId: { not: user.id } } : {}) }, 6, { createdAt: "desc" }),
    user ? recommendedTalentsFor(user.id, 5) : Promise.resolve([]),
    db.service.findMany({
      where: { status: "PUBLISHED", talentProfile: { isPublished: true }, coverUrl: { not: null }, ...(talent ? { talentProfileId: { not: talent.id } } : {}) },
      orderBy: { createdAt: "desc" },
      take: 2,
      include: serviceCardInclude,
    }),
    talent ? profileCompleteness(talent.id) : Promise.resolve(null),
    talent ? findGigsForTalent(talent.id, 3) : Promise.resolve([]),
    user
      ? db.booking.findMany({
          where: { status: { in: ["CONFIRMED", "AWAITING_PAYMENT"] }, eventDate: { gte: new Date() }, OR: [{ clientId: user.id }, ...(talent ? [{ talentProfileId: talent.id }] : [])] },
          orderBy: { eventDate: "asc" },
          take: 3,
          include: { talentProfile: { select: { displayName: true } }, client: { select: { name: true } } },
        })
      : Promise.resolve([]),
    talent ? db.mediaAsset.findMany({ where: { ownerId: user!.id, type: "IMAGE", visibility: "PUBLIC" }, orderBy: { createdAt: "desc" }, take: 12 }) : Promise.resolve([]),
  ]);
  const liked = await getLikedPostIds(user?.id, feed.posts.map((p) => p.id));
  const fallbackRecommended = recommended.length ? recommended : await listTalentCards(user ? { userId: { not: user.id } } : {}, 5);
  const [gigs, openGigs, talentDetails] = await Promise.all([
    gigMatches.length ? db.opportunity.findMany({ where: { id: { in: gigMatches.map((g) => g.opportunityId) } }, select: { id: true, title: true, city: true } }) : Promise.resolve([]),
    !talent ? db.opportunity.findMany({ where: publicOpportunityWhere(), orderBy: { createdAt: "desc" }, take: 3, include: opportunityCardInclude }) : Promise.resolve([]),
    talent ? db.talentProfile.findUnique({ where: { id: talent.id }, select: { headline: true, city: true, profileViews: true } }) : Promise.resolve(null),
  ]);

  // ── Interleaved discovery modules ──
  const modules: React.ReactNode[] = [
    emerging.length > 0 && (
      <Card key="emerging" className="p-5">
        <RailTitle href="/talent?emerging=1">
          <span className="flex items-center gap-1.5">
            <Sprout className="size-4 text-coral-500" /> {t.feed.emerging}
          </span>
        </RailTitle>
        <div className="-mx-1 flex gap-4 overflow-x-auto px-1 pb-1">
          {emerging.map((tal) => (
            <TalentCard key={tal.id} talent={tal} favorited={favs.talents.has(tal.id)} className="w-60 shrink-0" />
          ))}
        </div>
      </Card>
    ),
    services.length > 0 && (
      <Card key="services" className="p-5">
        <RailTitle href="/marketplace">{t.feed.servicesForYou}</RailTitle>
        <div className="grid gap-4 sm:grid-cols-2">
          {services.map((s) => (
            <ServiceCard key={s.id} service={s} favorited={favs.services.has(s.id)} />
          ))}
        </div>
      </Card>
    ),
    <Card key="categories" className="p-5">
      <RailTitle>{t.feed.categories}</RailTitle>
      <div className="flex flex-wrap gap-2">
        {taxonomy.top.map((c) => (
          <Link key={c.id} href={`/talent?category=${c.slug}`} className="rounded-full bg-muted px-3.5 py-1.5 text-sm font-semibold text-ink-soft hover:bg-brand-50 hover:text-brand-700">
            {c.name}
          </Link>
        ))}
      </div>
    </Card>,
  ].filter(Boolean);

  const tabs: FeedTab[] = ["for-you", "following", "recent"];

  return (
    <div className="grid grid-cols-1 gap-6 lg:grid-cols-[240px_minmax(0,1fr)] xl:grid-cols-[240px_minmax(0,1fr)_300px]">
      {/* ── Left rail ── */}
      <aside className="hidden space-y-4 lg:block">
        {user ? (
          <Card className="overflow-hidden">
            <div className="h-14 bg-gradient-to-r from-brand-600 to-coral-500" />
            <div className="-mt-8 px-4 pb-4">
              <Avatar src={talent?.avatarUrl ?? user.image} name={user.name} size="lg" className="ring-4 ring-surface" />
              <p className="mt-2 font-extrabold text-ink">{talent?.displayName ?? user.name}</p>
              <p className="text-xs text-ink-muted">{talentDetails?.headline ?? t.feed.member}</p>
              {talent && completeness ? (
                <div className="mt-3 space-y-2 border-t border-line pt-3">
                  <div className="flex items-center justify-between text-xs">
                    <span className="text-ink-muted">{t.feed.profileStrength}</span>
                    <span className="font-bold text-brand-700">{completeness.percent}%</span>
                  </div>
                  <div className="h-1.5 overflow-hidden rounded-full bg-muted">
                    <div className="h-full rounded-full bg-brand-600" style={{ width: `${completeness.percent}%` }} />
                  </div>
                  <p className="text-xs text-ink-muted">
                    {talentDetails?.profileViews ?? 0} {t.feed.views}
                  </p>
                  <div className="flex flex-col gap-1.5 pt-1">
                    <Button asChild size="sm" variant="secondary">
                      <Link href={`/talent/${talent.slug}`}>{t.shell.publicProfile}</Link>
                    </Button>
                    <Button asChild size="sm">
                      <Link href="/app/talent">
                        <LayoutDashboard /> {t.shell.artistPanel}
                      </Link>
                    </Button>
                  </div>
                </div>
              ) : (
                <div className="mt-3 border-t border-line pt-3">
                  <p className="text-xs text-ink-muted">{t.feed.becomeArtistBody}</p>
                  <Button asChild size="sm" className="mt-2 w-full">
                    <Link href="/app/talent/activate">
                      <Sparkles /> {t.shell.becomeArtist}
                    </Link>
                  </Button>
                </div>
              )}
            </div>
          </Card>
        ) : (
          <Card className="p-4">
            <p className="font-extrabold">{t.feed.guestTitle}</p>
            <p className="mt-1 text-xs text-ink-muted">{t.feed.guestBody}</p>
            <Button asChild size="sm" className="mt-3 w-full">
              <Link href="/register">{t.nav.register}</Link>
            </Button>
          </Card>
        )}
        {user && (
          <Card className="p-3">
            <p className="px-2 pb-1 text-[11px] font-bold tracking-wider text-ink-faint uppercase">{t.feed.quickLinks}</p>
            {[
              { href: "/app/me", label: t.shell.myHub, icon: UserCircle2 },
              { href: "/app/favorites", label: t.nav.favorites, icon: Heart },
              { href: "/app/bookings", label: t.nav.bookings, icon: CalendarCheck },
              { href: "/app/opportunities", label: t.nav.requests, icon: Briefcase },
              { href: "/app/content", label: t.nav.myContent, icon: Camera },
              { href: "/app/messages", label: t.nav.messages, icon: MessageSquare },
            ].map((l) => (
              <Link key={l.href} href={l.href} className="flex items-center gap-2.5 rounded-lg px-2 py-2 text-sm font-semibold text-ink-soft hover:bg-muted hover:text-ink">
                <l.icon className="size-4 text-ink-faint" /> {l.label}
              </Link>
            ))}
          </Card>
        )}
        {user && user.memberships.length > 0 && (
          <Card className="p-3">
            <p className="px-2 pb-1 text-[11px] font-bold tracking-wider text-ink-faint uppercase">{t.shell.myOrganizations}</p>
            {user.memberships.map((m) => (
              <Link key={m.organizationId} href={`/app/organizations/${m.organizationId}`} className="flex items-center gap-2.5 rounded-lg px-2 py-2 hover:bg-muted">
                <Avatar src={m.organization.logoUrl} name={m.organization.name} size="sm" className="rounded-lg" />
                <span className="min-w-0">
                  <span className="block truncate text-sm font-semibold">{m.organization.name}</span>
                  <span className="block text-xs text-brand-700">{t.shell.openDashboard}</span>
                </span>
              </Link>
            ))}
            <Link href="/app/organizations/new" className="flex items-center gap-2.5 rounded-lg px-2 py-2 text-sm text-ink-muted hover:bg-muted">
              <Building2 className="size-4" /> {t.nav.createOrganization}
            </Link>
          </Card>
        )}
      </aside>

      {/* ── Centre: search, composer, feed ── */}
      <section className="min-w-0 space-y-5">
        {showWelcome && user && <WelcomeCard name={user.name.split(" ")[0]!} intents={user.settings?.intents ?? []} hasTalent={!!talent} />}
        <Card className="overflow-hidden">
          <div className="bg-gradient-to-br from-brand-50 via-surface to-coral-100/40 p-5 sm:p-6">
            <p className="text-lg font-extrabold text-ink">{t.feed.smartTitle}</p>
            <p className="mt-0.5 text-sm text-ink-muted">{t.feed.smartSubtitle}</p>
            <SearchBox large className="mt-4" />
            <div className="mt-3 flex flex-wrap gap-2">
              {t.feed.examples.map((ex, i) => (
                <Link
                  key={ex}
                  href={`/search?q=${encodeURIComponent(ex)}`}
                  className={cn("rounded-full border border-brand-200 bg-surface px-3 py-1.5 text-xs font-medium text-brand-800 hover:bg-brand-100", i > 1 && "hidden sm:inline-flex")}
                >
                  {ex}
                </Link>
              ))}
            </div>
          </div>
        </Card>

        {talent ? (
          <PostComposer compact avatar={{ name: talent.displayName, src: talent.avatarUrl }} images={composerImages.map((m) => ({ id: m.id, url: mediaUrl(m) }))} />
        ) : user ? (
          <Card className="flex flex-col gap-3 p-5 sm:flex-row sm:items-center">
            <Sparkles className="size-6 shrink-0 text-brand-600" />
            <div className="flex-1">
              <p className="font-bold">{t.feed.becomeArtistTitle}</p>
              <p className="text-sm text-ink-muted">{t.feed.becomeArtistBody}</p>
            </div>
            <Button asChild size="sm">
              <Link href="/app/talent/activate">{t.shell.becomeArtist}</Link>
            </Button>
          </Card>
        ) : null}

        {user && (
          <div className="flex gap-1 rounded-full border border-line bg-surface p-1" role="tablist">
            {tabs.map((tb) => (
              <Link
                key={tb}
                href={tb === "for-you" ? "/app/posts" : `/app/posts?tab=${tb}`}
                role="tab"
                aria-selected={effectiveTab === tb}
                className={cn(
                  "flex-1 rounded-full px-3 py-1.5 text-center text-sm font-semibold transition-colors",
                  effectiveTab === tb ? "bg-ink text-white" : "text-ink-muted hover:text-ink",
                )}
              >
                {t.feed.tabs[tb]}
              </Link>
            ))}
          </div>
        )}

        {feed.posts.length ? (
          <FeedList key={effectiveTab} tab={effectiveTab} initial={feed.posts} initialCursor={feed.nextCursor} initialLiked={[...liked]} modules={modules} />
        ) : (
          <>
            <EmptyState icon={Heart} title={effectiveTab === "following" ? t.feed.emptyFollowing : t.explore.emptyPosts} />
            {modules}
          </>
        )}
      </section>

      {/* ── Right rail ── */}
      <aside className="hidden space-y-4 xl:block">
        <Card className="p-4">
          <RailTitle href="/talent" linkLabel={t.feed.seeAllArtists}>
            {t.feed.recommended}
          </RailTitle>
          <ul className="space-y-3">
            {fallbackRecommended.map((r) => (
              <li key={r.id} className="flex items-center gap-2.5">
                <Link href={`/talent/${r.slug}`} className="flex min-w-0 flex-1 items-center gap-2.5">
                  <Avatar src={r.avatarUrl} name={r.displayName} size="md" />
                  <span className="min-w-0">
                    <span className="block truncate text-sm font-bold hover:text-brand-700">{r.displayName}</span>
                    <span className="block truncate text-xs text-ink-muted">{[r.primaryCategory, r.city].filter(Boolean).join(" · ")}</span>
                  </span>
                </Link>
                {user && <FollowButton id={r.id} iconOnly />}
              </li>
            ))}
          </ul>
        </Card>

        {talent ? (
          <Card className="p-4">
            <RailTitle href="/app/talent/opportunities">
              <span className="flex items-center gap-1.5">
                <Sparkles className="size-4 text-brand-600" /> {t.feed.gigsForYou}
              </span>
            </RailTitle>
            {gigMatches.length ? (
              <ul className="space-y-2.5">
                {gigMatches.map((g) => {
                  const o = gigs.find((x) => x.id === g.opportunityId);
                  if (!o) return null;
                  return (
                    <li key={g.opportunityId}>
                      <Link href={`/opportunities/${o.id}`} className="block rounded-xl border border-line p-3 hover:border-brand-200 hover:bg-brand-50/50">
                        <p className="line-clamp-2 text-sm font-semibold">{o.title}</p>
                        <p className="mt-1 flex items-center justify-between text-xs text-ink-muted">
                          {o.city ?? "-"} <Badge tone="brand">{g.score}%</Badge>
                        </p>
                      </Link>
                    </li>
                  );
                })}
              </ul>
            ) : (
              <p className="text-xs text-ink-muted">{t.gigFinder.empty}</p>
            )}
          </Card>
        ) : (
          openGigs.length > 0 && (
            <Card className="p-4">
              <RailTitle href="/opportunities">{t.feed.openGigs}</RailTitle>
              <ul className="space-y-2.5">
                {openGigs.map((o) => (
                  <li key={o.id}>
                    <Link href={`/opportunities/${o.id}`} className="block rounded-xl border border-line p-3 hover:border-brand-200">
                      <p className="line-clamp-2 text-sm font-semibold">{o.title}</p>
                      <p className="mt-1 text-xs text-ink-muted">
                        {o.organization?.name ?? o.createdBy.name} · {plural(o._count.applications, t.opportunities.applicationsCount)}
                      </p>
                    </Link>
                  </li>
                ))}
              </ul>
            </Card>
          )
        )}

        {user && (
          <Card className="p-4">
            <RailTitle href="/app/bookings">{t.feed.upcoming}</RailTitle>
            {upcoming.length ? (
              <ul className="space-y-2">
                {upcoming.map((b) => (
                  <li key={b.id}>
                    <Link href={`/app/bookings/${b.id}`} className="flex items-center gap-2 text-sm hover:text-brand-700">
                      <CalendarCheck className="size-4 shrink-0 text-success-600" />
                      <span className="min-w-0 truncate">
                        {formatDate(b.eventDate, { day: "numeric", month: "short" })} · {talent && b.talentProfileId === talent.id ? b.client.name : b.talentProfile.displayName}
                      </span>
                    </Link>
                  </li>
                ))}
              </ul>
            ) : (
              <p className="text-xs text-ink-muted">{t.feed.noUpcoming}</p>
            )}
          </Card>
        )}

        <p className="flex flex-wrap gap-x-3 gap-y-1 px-2 text-xs text-ink-faint">
          <Link href="/pricing" className="hover:underline">
            {t.nav.pricing}
          </Link>
          <Link href="/legal/terms" className="hover:underline">
            {t.legal.terms}
          </Link>
          <Link href="/legal/privacy" className="hover:underline">
            {t.legal.privacy}
          </Link>
          <span>© RISE</span>
        </p>
      </aside>
    </div>
  );
}
