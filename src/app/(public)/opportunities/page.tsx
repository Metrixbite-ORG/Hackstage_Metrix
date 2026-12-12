import type { Metadata } from "next";
import Link from "next/link";
import { Briefcase, Plus } from "lucide-react";
import { OpportunityType } from "@/generated/prisma/enums";
import { labels, t } from "@/lib/i18n";
import { getCurrentUser } from "@/lib/auth/session";
import { getTaxonomy } from "@/server/services/talent-queries";
import { searchOpportunities } from "@/server/services/opportunity-queries";
import { OpportunityCard } from "@/features/opportunities/opportunity-card";
import { EmptyState, PageHeader, Pagination } from "@/components/shared";
import { Button } from "@/components/ui/button";
import { Checkbox, Input, Select } from "@/components/ui/input";
import { Badge } from "@/components/ui/primitives";
import { AIBanner } from "@/components/ai/ai-banner";
import { findGigsForTalent } from "@/server/matching/gig-finder";
import { db } from "@/lib/db";

export const metadata: Metadata = { title: t.opportunities.title };
export const dynamic = "force-dynamic";

export default async function OpportunitiesPage({ searchParams }: { searchParams: Promise<Record<string, string | undefined>> }) {
  const sp = await searchParams;
  const type = Object.values(OpportunityType).includes(sp.type as OpportunityType) ? (sp.type as OpportunityType) : undefined;
  const [result, taxonomy, user] = await Promise.all([
    searchOpportunities({ q: sp.q, type, category: sp.category || undefined, city: sp.city || undefined, remote: sp.remote === "1", page: Number(sp.page) || 1 }),
    getTaxonomy(),
    getCurrentUser(),
  ]);
  const matches = user?.talentProfile ? await findGigsForTalent(user.talentProfile.id, 3) : [];
  const matchGigs = matches.length ? await db.opportunity.findMany({ where: { id: { in: matches.map((m) => m.opportunityId) } }, select: { id: true, title: true } }) : [];
  return (
    <div className="container-page py-10">
      <PageHeader
        title={t.opportunities.title}
        subtitle={t.opportunities.subtitle}
        actions={
          <>
            {user?.talentProfile && (
              <Button asChild variant="secondary">
                <Link href="/app/talent/opportunities">{t.dashboard.gigFinderCta}</Link>
              </Button>
            )}
            <Button asChild>
              <Link href={user ? "/app/opportunities/new" : "/login?next=/app/opportunities/new"}>
                <Plus /> {t.dashboard.postGig}
              </Link>
            </Button>
          </>
        }
      />
      {user?.talentProfile ? (
        <AIBanner title={t.aiEntry.gigsTitle} body={t.aiEntry.gigsBody} href="/app/talent/opportunities" cta={t.aiEntry.gigsCta} className="mb-6">
          {matchGigs.length > 0 && (
            <ul className="grid gap-2 md:grid-cols-3">
              {matches.map((m) => {
                const g = matchGigs.find((x) => x.id === m.opportunityId);
                if (!g) return null;
                return (
                  <li key={g.id}>
                    <Link href={`/opportunities/${g.id}`} className="flex items-center gap-2 rounded-xl border border-line bg-surface p-3 hover:border-brand-200">
                      <span className="min-w-0 flex-1">
                        <span className="block truncate text-sm font-semibold">{g.title}</span>
                        <span className="block truncate text-xs text-ink-muted">{m.reasons[0]}</span>
                      </span>
                      <Badge tone="brand">{m.score}%</Badge>
                    </Link>
                  </li>
                );
              })}
            </ul>
          )}
        </AIBanner>
      ) : (
        <AIBanner
          title={t.aiEntry.postGigTitle}
          body={user ? t.aiEntry.postGigBody : t.aiEntry.postGigGuestBody}
          href={user ? "/app/opportunities/new" : "/login?next=/app/opportunities/new"}
          cta={t.aiEntry.postGigCta}
          className="mb-6"
        />
      )}
      <form className="mb-6 grid gap-3 rounded-card border border-line bg-surface p-4 sm:grid-cols-2 lg:grid-cols-[1fr_200px_200px_160px_auto_auto]" action="/opportunities">
        <Input name="q" defaultValue={sp.q} placeholder={t.common.search} aria-label={t.common.search} />
        <Select name="type" defaultValue={type ?? ""} aria-label={t.opportunities.filters.type}>
          <option value="">{t.opportunities.filters.type}: {t.common.all}</option>
          {Object.values(OpportunityType).map((v) => (
            <option key={v} value={v}>
              {labels.opportunityType[v]}
            </option>
          ))}
        </Select>
        <Select name="category" defaultValue={sp.category ?? ""} aria-label={t.opportunities.filters.category}>
          <option value="">{t.opportunities.filters.category}: {t.common.all}</option>
          {taxonomy.top.map((c) => (
            <option key={c.id} value={c.slug}>
              {c.name}
            </option>
          ))}
        </Select>
        <Input name="city" defaultValue={sp.city} placeholder={t.opportunities.filters.city} aria-label={t.opportunities.filters.city} />
        <Checkbox name="remote" value="1" defaultChecked={sp.remote === "1"} label={t.opportunities.filters.remoteOnly} className="items-center self-center" />
        <Button type="submit">{t.common.filter}</Button>
      </form>
      {result.items.length ? (
        <div className="grid gap-4 lg:grid-cols-2">
          {result.items.map((o) => (
            <OpportunityCard key={o.id} opportunity={o} />
          ))}
        </div>
      ) : (
        <EmptyState icon={Briefcase} title={t.opportunities.empty} />
      )}
      <Pagination page={result.page} totalPages={result.totalPages} basePath="/opportunities" params={sp} />
    </div>
  );
}
