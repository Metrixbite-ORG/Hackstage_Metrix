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
