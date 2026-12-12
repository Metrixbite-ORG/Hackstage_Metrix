import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { BadgeCheck, Globe, MapPin } from "lucide-react";
import { db } from "@/lib/db";
import { labels, t } from "@/lib/i18n";
import { opportunityCardInclude, publicOpportunityWhere } from "@/server/services/opportunity-queries";
import { Avatar, Badge } from "@/components/ui/primitives";
import { DemoBadge, EmptyState, MediaImage, SectionHeader } from "@/components/shared";
import { OpportunityCard } from "@/features/opportunities/opportunity-card";

export const dynamic = "force-dynamic";

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }): Promise<Metadata> {
  const { slug } = await params;
  const org = await db.organization.findUnique({ where: { slug }, select: { name: true } });
  return { title: org?.name ?? t.common.notFound };
}

export default async function OrganizationPublicPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const org = await db.organization.findUnique({ where: { slug } });
  if (!org) notFound();
  const opportunities = await db.opportunity.findMany({
    where: { AND: [publicOpportunityWhere(), { organizationId: org.id }] },
    orderBy: { createdAt: "desc" },
    include: opportunityCardInclude,
  });
  return (
    <div className="pb-16">
      <div className="relative h-48 bg-night sm:h-64">
        <MediaImage src={org.coverUrl} alt="" aspect="h-full" />
        <div className="absolute inset-0 bg-gradient-to-t from-night/70 to-transparent" />
      </div>
      <div className="container-page">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-start">
          <Avatar src={org.logoUrl} name={org.name} size="xl" className="-mt-12 shrink-0 rounded-3xl ring-4 ring-canvas" />
          <div className="sm:pt-4">
            <div className="flex flex-wrap items-center gap-2">
              <h1 className="text-3xl font-extrabold tracking-tight">{org.name}</h1>
              {org.isVerified && <BadgeCheck className="size-6 text-brand-600" aria-label={t.organizations.verified} />}
              {org.isDemo && <DemoBadge />}
            </div>
            <div className="mt-1 flex flex-wrap items-center gap-3 text-sm text-ink-muted">
              <Badge tone="brand">{labels.organizationType[org.type]}</Badge>
              {org.city && (
                <span className="flex items-center gap-1">
                  <MapPin className="size-4" /> {org.city}
                </span>
              )}
              {org.website && (
                <a href={/^https?:\/\//i.test(org.website) ? org.website : `https://${org.website}`} target="_blank" rel="noopener noreferrer nofollow" className="flex items-center gap-1 hover:text-brand-700">
                  <Globe className="size-4" /> {t.organizations.website}
                </a>
              )}
            </div>
          </div>
        </div>
        {org.description && <p className="mt-8 max-w-3xl leading-relaxed whitespace-pre-line text-ink-soft">{org.description}</p>}
        <section className="mt-12">
          <SectionHeader title={t.organizations.openOpportunities} />
          {opportunities.length ? (
            <div className="grid gap-4 lg:grid-cols-2">
              {opportunities.map((o) => (
                <OpportunityCard key={o.id} opportunity={o} />
              ))}
            </div>
          ) : (
            <EmptyState title={t.opportunities.empty} />
          )}
        </section>
      </div>
    </div>
  );
}
