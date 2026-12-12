import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { CheckCircle2, Clock, Globe2, MapPin, ShieldAlert } from "lucide-react";
import { db } from "@/lib/db";
import { getCurrentUser } from "@/lib/auth/session";
import { labels, t } from "@/lib/i18n";
import { roleAllows } from "@/server/permissions";
import { getFavoriteSets } from "@/server/services/talent-queries";
import { Avatar, Badge, Card } from "@/components/ui/primitives";
import { DemoBadge, MediaImage, Notice } from "@/components/shared";
import { formatServicePrice } from "@/features/services/service-card";
import { BookingRequestDialog } from "@/features/bookings/booking-request-dialog";
import { FavoriteButton } from "@/features/social/toggle-buttons";

export const dynamic = "force-dynamic";

export async function generateMetadata({ params }: { params: Promise<{ id: string }> }): Promise<Metadata> {
  const { id } = await params;
  const s = await db.service.findUnique({ where: { id }, select: { title: true, status: true } });
  return { title: s?.status === "PUBLISHED" ? s.title : t.common.notFound };
}

export default async function ServicePage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const [service, user] = await Promise.all([
    db.service.findUnique({
      where: { id },
      include: {
        category: true,
        talentProfile: { include: { services: { where: { status: "PUBLISHED" }, select: { id: true, title: true } } } },
      },
    }),
    getCurrentUser(),
  ]);
  const isOwner = !!user && service?.talentProfile.userId === user.id;
  if (!service || ((service.status !== "PUBLISHED" || !service.talentProfile.isPublished) && !isOwner)) notFound();
  const favs = await getFavoriteSets(user?.id);
  const p = service.talentProfile;
  const orgs = (user?.memberships ?? []).filter((m) => roleAllows(m.role, "manageBookings")).map((m) => ({ id: m.organizationId, name: m.organization.name }));

  return (
    <div className="container-page py-10">
      <div className="grid grid-cols-1 gap-8 lg:grid-cols-[1fr_360px]">
        <div>
          <MediaImage src={service.coverUrl} alt={service.title} aspect="aspect-[16/9]" className="rounded-[1.5rem]" priority />
          <div className="mt-6 flex flex-wrap items-center gap-2">
            {service.category && <Badge tone="brand">{service.category.name}</Badge>}
            <Badge tone="outline">{labels.pricingType[service.pricingType]}</Badge>
            {service.isDemo && <DemoBadge />}
          </div>
          <h1 className="mt-3 text-3xl font-extrabold tracking-tight sm:text-4xl">{service.title}</h1>
          <p className="mt-5 leading-relaxed whitespace-pre-line text-ink-soft">{service.description}</p>
          {service.deliverables.length > 0 && (
            <div className="mt-8">
              <h2 className="mb-3 text-lg font-bold">{t.services.deliverablesTitle}</h2>
              <ul className="grid gap-2 sm:grid-cols-2">
                {service.deliverables.map((d) => (
                  <li key={d} className="flex items-start gap-2 text-sm text-ink-soft">
                    <CheckCircle2 className="mt-0.5 size-4 shrink-0 text-brand-600" /> {d}
                  </li>
                ))}
              </ul>
            </div>
          )}
        </div>
        <aside className="space-y-4">
          <Card className="space-y-4 p-6">
            <p className="text-3xl font-extrabold">{formatServicePrice(service.pricingType, service.basePriceMinor, service.currency)}</p>
            <div className="space-y-2 text-sm text-ink-soft">
              {service.durationText && (
                <p className="flex items-center gap-2">
                  <Clock className="size-4 text-ink-faint" /> {service.durationText}
                </p>
              )}
              {service.locationNote && (
                <p className="flex items-center gap-2">
                  <MapPin className="size-4 text-ink-faint" /> {service.locationNote}
                </p>
              )}
              {service.remoteAvailable && (
                <p className="flex items-center gap-2">
                  <Globe2 className="size-4 text-ink-faint" /> {t.services.remote}
                </p>
              )}
              {service.cancellationTerms && (
                <p className="flex items-start gap-2">
                  <ShieldAlert className="mt-0.5 size-4 shrink-0 text-ink-faint" /> {t.services.cancellationTitle}: {service.cancellationTerms}
                </p>
              )}
            </div>
            {!isOwner && (
              <div className="flex gap-2">
                <BookingRequestDialog
                  talentProfileId={p.id}
                  talentName={p.displayName}
                  services={p.services}
                  defaultServiceId={service.id}
                  organizations={orgs}
                  signedIn={!!user}
                  loginNext={`/services/${service.id}`}
                  label={t.services.request}
                  className="flex-1"
                />
                <FavoriteButton id={service.id} kind="service" initial={favs.services.has(service.id)} className="size-10 border border-line" />
              </div>
            )}
            <Notice tone="neutral">{t.bookings.requestHint}</Notice>
          </Card>
          <Card className="p-5">
            <Link href={`/talent/${p.slug}`} className="flex items-center gap-3">
              <Avatar src={p.avatarUrl} name={p.displayName} size="lg" />
              <div className="min-w-0">
                <p className="text-xs text-ink-muted">{t.services.byArtist}</p>
                <p className="truncate font-bold hover:text-brand-700">{p.displayName}</p>
                {p.headline && <p className="line-clamp-2 text-xs text-ink-muted">{p.headline}</p>}
              </div>
            </Link>
          </Card>
        </aside>
      </div>
    </div>
  );
}
