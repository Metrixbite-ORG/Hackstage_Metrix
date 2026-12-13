import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Award, CalendarClock, Sparkle, Globe, AtSign, Languages, MapPin, Plane, Sprout, Wifi, PlayCircle, Briefcase } from "lucide-react";
import { db } from "@/lib/db";
import { getCurrentUser } from "@/lib/auth/session";
import { t, plural } from "@/lib/i18n";
import { mediaUrl } from "@/server/storage/urls";
import { isEmerging, getFavoriteSets } from "@/server/services/talent-queries";
import { getLikedPostIds, listPublicPosts } from "@/server/services/content-queries";
import { roleAllows } from "@/server/permissions";
import { Avatar, Badge, Card } from "@/components/ui/primitives";
import { DemoBadge, EmptyState, MediaImage, Notice } from "@/components/shared";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/overlays";
import { FavoriteButton, FollowButton } from "@/features/social/toggle-buttons";
import { BookingRequestDialog } from "@/features/bookings/booking-request-dialog";
import { PostCard } from "@/features/social/post-card";
import { formatServicePrice } from "@/features/services/service-card";
import { ShareButton } from "@/features/talent/share-button";
import { ContactButton } from "@/features/messages/contact-button";
import { Stars } from "@/features/reviews/review-form";
import { formatRelative } from "@/lib/format";
import { themeStyle } from "@/config/profile-themes";
import { loadPublicShowcase } from "@/server/services/showcase";
import { ShowcasePlayer } from "@/features/talent/showcase-player";
import { AvailabilityCalendar } from "@/features/talent/availability-calendar";
import { FitCheck } from "@/features/talent/fit-check";

export const dynamic = "force-dynamic";

async function loadProfile(slug: string) {
  return db.talentProfile.findUnique({
    where: { slug },
    include: {
      categories: { include: { category: true } },
      skills: { include: { skill: true } },
      services: { where: { status: "PUBLISHED" }, orderBy: { createdAt: "asc" }, include: { category: true } },
      portfolioItems: {
        where: { isPublished: true, mediaAsset: { visibility: "PUBLIC" } },
        orderBy: [{ isFeatured: "desc" }, { sortOrder: "asc" }],
        include: { mediaAsset: true, collection: true },
      },
      _count: { select: { followers: true } },
    },
  });
}

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }): Promise<Metadata> {
  const { slug } = await params;
  const p = await db.talentProfile.findUnique({ where: { slug }, select: { displayName: true, headline: true, isPublished: true } });
  if (!p?.isPublished) return { title: t.common.notFound };
  return { title: p.displayName, description: p.headline ?? undefined };
}

export default async function TalentProfilePage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const [profile, user] = await Promise.all([loadProfile(slug), getCurrentUser()]);
  const isOwner = !!user && profile?.userId === user.id;
  if (!profile || (!profile.isPublished && !isOwner)) notFound();
  if (!isOwner) {
    // Lightweight analytics counter; owners viewing their own profile are not counted.
    await db.talentProfile.update({ where: { id: profile.id }, data: { profileViews: { increment: 1 } } }).catch(() => undefined);
  }

  const [posts, favs, follow, reviews] = await Promise.all([
    listPublicPosts({ take: 9, talentProfileId: profile.id }),
    getFavoriteSets(user?.id),
    user ? db.follow.findUnique({ where: { followerId_talentProfileId: { followerId: user.id, talentProfileId: profile.id } } }) : null,
    db.review.findMany({ where: { talentProfileId: profile.id }, orderBy: { createdAt: "desc" }, take: 20, include: { author: { select: { name: true } } } }),
  ]);
  const now = new Date();
  const [blocked, bookedDates, showcase] = await Promise.all([
    db.availabilityPeriod.findMany({
      where: { talentProfileId: profile.id, endDate: { gte: new Date(now.getTime() - 31 * 86400000) } },
      orderBy: { startDate: "asc" },
      take: 60,
      select: { id: true, startDate: true, endDate: true },
    }),
    // Only the dates are public - never the client, notes or amounts.
    db.booking.findMany({
      where: { talentProfileId: profile.id, status: { in: ["CONFIRMED", "AWAITING_PAYMENT", "IN_PROGRESS"] }, eventDate: { gte: new Date(now.getTime() - 31 * 86400000) } },
      select: { eventDate: true },
      take: 60,
    }),
    loadPublicShowcase(profile),
  ]);
  const avgRating = reviews.length ? reviews.reduce((s, r) => s + r.rating, 0) / reviews.length : null;
  const liked = await getLikedPostIds(user?.id, posts.map((p) => p.id));

  const top = profile.categories.filter((c) => c.category.kind !== "GENRE");
  const genres = profile.categories.filter((c) => c.category.kind === "GENRE");
  const emerging = isEmerging(profile.experienceYears);
  const orgs = (user?.memberships ?? []).filter((m) => roleAllows(m.role, "manageBookings")).map((m) => ({ id: m.organizationId, name: m.organization.name }));
  const bookingProps = {
    talentProfileId: profile.id,
    talentName: profile.displayName,
    services: profile.services.map((s) => ({ id: s.id, title: s.title })),
    organizations: orgs,
    signedIn: !!user,
    loginNext: `/talent/${profile.slug}`,
    unavailable: [
      ...blocked.map((b) => ({ start: b.startDate.toISOString().slice(0, 10), end: b.endDate.toISOString().slice(0, 10) })),
      ...bookedDates.filter((b) => b.eventDate).map((b) => ({ start: b.eventDate!.toISOString().slice(0, 10), end: b.eventDate!.toISOString().slice(0, 10) })),
    ],
  };
  const socials = profile.showSocialLinks
    ? [
        profile.website && { href: /^https?:\/\//i.test(profile.website) ? profile.website : `https://${profile.website}`, label: "Website", icon: Globe },
        profile.instagram && { href: profile.instagram.startsWith("http") ? profile.instagram : `https://instagram.com/${profile.instagram.replace("@", "")}`, label: "Instagram", icon: AtSign },
        profile.youtube && { href: profile.youtube.startsWith("http") ? profile.youtube : `https://youtube.com/${profile.youtube}`, label: "YouTube", icon: PlayCircle },
      ].filter((v): v is { href: string; label: string; icon: typeof Globe } => !!v)
    : [];

  return (
    <div className="pb-16" style={themeStyle(profile.accentTheme)}>
      {!profile.isPublished && (
        <div className="bg-warning-50 py-2 text-center text-sm font-semibold text-warning-600">{t.talent.previewBanner}</div>
      )}
      <div className="relative h-56 bg-night sm:h-80">
        <MediaImage src={profile.coverUrl ?? (profile.portfolioItems[0] ? mediaUrl(profile.portfolioItems[0].mediaAsset) : null)} alt="" aspect="h-full" priority />
        <div className="absolute inset-0 bg-gradient-to-t from-night/70 to-transparent" />
        <div className="absolute inset-x-0 bottom-0 h-1.5 bg-gradient-to-r from-[var(--pa)] to-[var(--pa-to)]" />
      </div>

      <div className="container-page">
        <div className="relative flex flex-col gap-6 lg:flex-row lg:items-start lg:justify-between">
          <div className="flex min-w-0 flex-col gap-4 sm:flex-row sm:items-start">
            <Avatar src={profile.avatarUrl} name={profile.displayName} size="xl" className="-mt-16 shrink-0 ring-4 ring-canvas sm:-mt-20 sm:size-36" />
            <div className="sm:pt-4">
              <div className="flex flex-wrap items-center gap-2">
                <h1 className="text-3xl font-extrabold tracking-tight sm:text-4xl">{profile.displayName}</h1>
                {profile.isDemo && <DemoBadge />}
              </div>
              {profile.headline && <p className="mt-1 text-lg text-ink-soft">{profile.headline}</p>}
              {profile.highlights.length > 0 && (
                <ul className="mt-2 flex flex-wrap gap-1.5">
                  {profile.highlights.map((h) => (
                    <li key={h} className="inline-flex items-center gap-1 rounded-full bg-[var(--pa-soft)] px-2.5 py-1 text-xs font-bold text-[var(--pa)]">
                      <Sparkle className="size-3" aria-hidden /> {h}
                    </li>
                  ))}
                </ul>
              )}
              <div className="mt-2 flex flex-wrap items-center gap-x-4 gap-y-1 text-sm text-ink-muted">
                {profile.showCity && profile.city && (
                  <span className="flex items-center gap-1">
                    <MapPin className="size-4" /> {profile.city}
                  </span>
                )}
                <span>
                  {plural(profile._count.followers, t.talent.followers)}
                </span>
                {avgRating != null ? (
                  <span className="flex items-center gap-1.5">
                    <Stars value={avgRating} /> {avgRating.toFixed(1)} · {plural(reviews.length, t.reviews.count)}
                  </span>
                ) : (
                  <span>{t.talent.noReviewsYet}</span>
                )}
              </div>
            </div>
          </div>
          <div className="flex shrink-0 flex-wrap items-center gap-2 lg:max-w-[560px] lg:justify-end lg:pt-4">
            {isOwner ? (
              <Link href="/app/talent/profile" className="inline-flex h-10 items-center rounded-full bg-ink px-5 text-sm font-semibold text-white hover:bg-ink-soft">
                {t.common.edit}
              </Link>
            ) : (
              <>
                <BookingRequestDialog {...bookingProps} />
                <ContactButton userId={profile.userId} signedIn={!!user} loginNext={`/talent/${profile.slug}`} />
                <FollowButton id={profile.id} initial={!!follow} />
                <FavoriteButton id={profile.id} initial={favs.talents.has(profile.id)} variant="full" />
              </>
            )}
            <ShareButton path={`/talent/${profile.slug}`} title={profile.displayName} />
          </div>
        </div>

        <div className="mt-6 flex flex-wrap gap-2">
          {emerging && (
            <Badge tone="coral">
              <Sprout /> {t.talent.emergingBadge}
            </Badge>
          )}
          {top.map((c) => (
            <Badge key={c.categoryId} tone={c.isPrimary ? "brand" : "neutral"}>
              {c.category.name}
            </Badge>
          ))}
          {genres.map((c) => (
            <Badge key={c.categoryId} tone="outline">
              {c.category.name}
            </Badge>
          ))}
        </div>

        {showcase.length > 0 && (
          <div className="mt-8">
            <ShowcasePlayer slides={showcase} title={profile.showcaseTitle} name={profile.displayName} />
          </div>
        )}

        <div className="mt-10 grid grid-cols-1 gap-8 lg:grid-cols-[1fr_320px]">
          <Tabs defaultValue="portfolio">
            <TabsList>
              <TabsTrigger value="portfolio">{t.talent.portfolio}</TabsTrigger>
              <TabsTrigger value="services">
                {t.talent.services} ({profile.services.length})
              </TabsTrigger>
              <TabsTrigger value="posts">{t.talent.posts}</TabsTrigger>
              <TabsTrigger value="about">{t.talent.about}</TabsTrigger>
              <TabsTrigger value="reviews">
                {t.reviews.title} ({reviews.length})
              </TabsTrigger>
            </TabsList>

            <TabsContent value="portfolio" className="mt-6">
              {profile.portfolioItems.length ? (
                <div className="grid grid-cols-2 gap-3 md:grid-cols-3">
                  {profile.portfolioItems.map((item, i) => (
                    <figure key={item.id} className={i === 0 ? "col-span-2 row-span-2" : ""}>
                      {item.mediaAsset.type === "VIDEO" ? (
                        <video src={mediaUrl(item.mediaAsset)} controls preload="metadata" className="aspect-square w-full rounded-xl bg-night object-cover" />
                      ) : item.mediaAsset.type === "AUDIO" ? (
                        <div className="flex aspect-square flex-col justify-end rounded-xl bg-brand-50 p-3">
                          <audio src={mediaUrl(item.mediaAsset)} controls preload="none" className="w-full" />
                        </div>
                      ) : (
                        <MediaImage src={mediaUrl(item.mediaAsset)} alt={item.title ?? item.mediaAsset.title ?? profile.displayName} aspect="aspect-square" className="rounded-xl" />
                      )}
                      {(item.title || item.mediaAsset.title) && (
                        <figcaption className="mt-1.5 truncate text-xs font-semibold text-ink-soft">{item.title ?? item.mediaAsset.title}</figcaption>
                      )}
                    </figure>
                  ))}
                </div>
              ) : (
                <EmptyState title={t.talent.noPortfolio} />
              )}
            </TabsContent>

            <TabsContent value="services" className="mt-6 space-y-4">
              {profile.services.length ? (
                profile.services.map((s) => (
                  <Card key={s.id} className="flex flex-col gap-4 p-5 sm:flex-row">
                    <MediaImage src={s.coverUrl} alt={s.title} aspect="aspect-[4/3]" className="w-full shrink-0 rounded-xl sm:w-44" />
                    <div className="min-w-0 flex-1">
                      <div className="flex flex-wrap items-start justify-between gap-2">
                        <Link href={`/services/${s.id}`} className="text-lg font-bold hover:text-brand-700">
                          {s.title}
                        </Link>
                        <span className="font-bold">{formatServicePrice(s.pricingType, s.basePriceMinor, s.currency)}</span>
                      </div>
                      <p className="mt-1 line-clamp-3 text-sm text-ink-muted">{s.description}</p>
                      {!isOwner && (
                        <div className="mt-3">
                          <BookingRequestDialog {...bookingProps} defaultServiceId={s.id} label={t.services.request} variant="soft" />
                        </div>
                      )}
                    </div>
                  </Card>
                ))
              ) : (
                <EmptyState title={t.talent.noServices} />
              )}
            </TabsContent>

            <TabsContent value="posts" className="mt-6">
              {posts.length ? (
                <div className="columns-1 gap-4 space-y-4 sm:columns-2">
                  {posts.map((p) => (
                    <PostCard key={p.id} post={p} liked={liked.has(p.id)} />
                  ))}
                </div>
              ) : (
                <EmptyState title={t.talent.noPosts} />
              )}
            </TabsContent>

            <TabsContent value="reviews" className="mt-6 space-y-3">
              {reviews.length ? (
                reviews.map((r) => (
                  <Card key={r.id} className="p-5">
                    <div className="flex items-center justify-between gap-2">
                      <Stars value={r.rating} />
                      <Badge tone="success">{t.reviews.verified}</Badge>
                    </div>
                    <p className="mt-2 text-sm leading-relaxed text-ink-soft">{r.body}</p>
                    <p className="mt-2 text-xs text-ink-faint">
                      {r.author.name} · {formatRelative(r.createdAt)}
                      {r.isDemo ? ` · ${t.common.demoData}` : ""}
                    </p>
                  </Card>
                ))
              ) : (
                <EmptyState title={t.reviews.none} />
              )}
            </TabsContent>

            <TabsContent value="about" className="mt-6 space-y-6">
              {profile.bio && <p className="leading-relaxed whitespace-pre-line text-ink-soft">{profile.bio}</p>}
              {profile.showExperience && profile.achievements && (
                <div>
                  <h3 className="mb-1 flex items-center gap-2 font-bold">
                    <Award className="size-4 text-brand-600" /> {t.talent.achievements}
                  </h3>
                  <p className="text-sm leading-relaxed whitespace-pre-line text-ink-muted">{profile.achievements}</p>
                </div>
              )}
              {profile.showExperience && profile.collaborations && (
                <div>
                  <h3 className="mb-1 flex items-center gap-2 font-bold">
                    <Briefcase className="size-4 text-brand-600" /> {t.talent.collaborations}
                  </h3>
                  <p className="text-sm leading-relaxed whitespace-pre-line text-ink-muted">{profile.collaborations}</p>
                </div>
              )}
              {profile.skills.length > 0 && (
                <div>
                  <h3 className="mb-2 font-bold">{t.talent.skills}</h3>
                  <div className="flex flex-wrap gap-1.5">
                    {profile.skills.map((s) => (
                      <Badge key={s.skillId}>{s.skill.name}</Badge>
                    ))}
                  </div>
                </div>
              )}
            </TabsContent>
          </Tabs>

          <aside className="space-y-4">
            {!isOwner && profile.isPublished && <FitCheck talentProfileId={profile.id} name={profile.displayName} />}
            <Card className="space-y-4 p-5 text-sm">
              {profile.showExperience && profile.experienceYears != null && (
                <p className="flex items-center gap-2 text-ink-soft">
                  <Award className="size-4 text-ink-faint" /> {plural(profile.experienceYears, t.talent.yearsExperience)}
                </p>
              )}
              {profile.languages.length > 0 && (
                <p className="flex items-center gap-2 text-ink-soft">
                  <Languages className="size-4 text-ink-faint" /> {profile.languages.join(", ")}
                </p>
              )}
              {profile.travelAvailable && (
                <p className="flex items-center gap-2 text-ink-soft">
                  <Plane className="size-4 text-ink-faint" /> {t.talent.travel}
                </p>
              )}
              {profile.remoteAvailable && (
                <p className="flex items-center gap-2 text-ink-soft">
                  <Wifi className="size-4 text-ink-faint" /> {t.talent.remote}
                </p>
              )}
              <div className="border-t border-line pt-4">
                <p className="mb-1 flex items-center gap-2 font-bold">
                  <CalendarClock className="size-4 text-[var(--pa)]" /> {t.calendar.publicTitle}
                </p>
                <p className="text-ink-muted">{profile.availabilityNote || t.talent.availabilityUnknown}</p>
                <div className="mt-3">
                  <AvailabilityCalendar
                    months={1}
                    blocks={blocked.map((b) => ({ start: b.startDate.toISOString().slice(0, 10), end: b.endDate.toISOString().slice(0, 10) }))}
                    bookings={bookedDates.filter((b) => b.eventDate).map((b) => ({ date: b.eventDate!.toISOString().slice(0, 10) }))}
                  />
                  <p className="mt-2 text-xs text-ink-faint">{t.calendar.publicNote}</p>
                </div>
              </div>
              {socials.length > 0 && (
                <div className="flex flex-wrap gap-2 border-t border-line pt-4">
                  {socials.map((s) => (
                    <a
                      key={s.label}
                      href={s.href}
                      target="_blank"
                      rel="noopener noreferrer nofollow"
                      className="inline-flex items-center gap-1.5 rounded-full border border-line px-3 py-1.5 text-xs font-semibold text-ink-soft hover:bg-muted"
                    >
                      <s.icon className="size-3.5" /> {s.label}
                    </a>
                  ))}
                </div>
              )}
            </Card>
            {!isOwner && <Notice tone="neutral">{t.posts.rightsNote}</Notice>}
          </aside>
        </div>
      </div>
    </div>
  );
}
