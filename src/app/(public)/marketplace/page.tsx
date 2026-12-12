import type { Metadata } from "next";
import { Store } from "lucide-react";
import { t } from "@/lib/i18n";
import { getCurrentUser } from "@/lib/auth/session";
import { getFavoriteSets, getTaxonomy } from "@/server/services/talent-queries";
import { searchServices } from "@/server/services/content-queries";
import { ServiceCard } from "@/features/services/service-card";
import { EmptyState, PageHeader, Pagination } from "@/components/shared";
import { AIBanner } from "@/components/ai/ai-banner";
import { Button } from "@/components/ui/button";
import { Checkbox, Input, Select } from "@/components/ui/input";

export const metadata: Metadata = { title: t.services.marketplaceTitle };
export const dynamic = "force-dynamic";

export default async function MarketplacePage({ searchParams }: { searchParams: Promise<Record<string, string | undefined>> }) {
  const sp = await searchParams;
  const user = await getCurrentUser();
  const [result, taxonomy, favs] = await Promise.all([
    searchServices({ q: sp.q, category: sp.category || undefined, maxPrice: Number(sp.maxPrice) || undefined, remote: sp.remote === "1", page: Number(sp.page) || 1 }),
    getTaxonomy(),
    getFavoriteSets(user?.id),
  ]);
  return (
    <div className="container-page py-10">
      <PageHeader title={t.services.marketplaceTitle} subtitle={t.services.marketplaceSubtitle} />
      <AIBanner title={t.aiEntry.servicesTitle} body={t.aiEntry.servicesBody} className="mb-6">
        <form action="/search" className="flex flex-col gap-2 sm:flex-row">
          <Input name="q" required minLength={3} placeholder={t.aiEntry.servicesPlaceholder} aria-label={t.aiEntry.servicesTitle} className="flex-1 bg-surface" />
          <Button type="submit">{t.aiEntry.servicesCta}</Button>
        </form>
      </AIBanner>
      <form className="mb-6 grid gap-3 rounded-card border border-line bg-surface p-4 sm:grid-cols-2 lg:grid-cols-[1fr_220px_180px_auto_auto]" action="/marketplace">
        <Input name="q" defaultValue={sp.q} placeholder={t.common.search} aria-label={t.common.search} />
        <Select name="category" defaultValue={sp.category ?? ""} aria-label={t.services.category}>
          <option value="">{t.services.category}: {t.common.all}</option>
          {taxonomy.top.map((c) => (
            <option key={c.id} value={c.slug}>
              {c.name}
            </option>
          ))}
        </Select>
        <Input name="maxPrice" type="number" min={0} defaultValue={sp.maxPrice} placeholder={t.talent.filters.maxBudget} aria-label={t.talent.filters.maxBudget} />
        <Checkbox name="remote" value="1" defaultChecked={sp.remote === "1"} label={t.services.remote} className="items-center self-center" />
        <Button type="submit">{t.common.filter}</Button>
      </form>
      {result.items.length ? (
        <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
          {result.items.map((s) => (
            <ServiceCard key={s.id} service={s} favorited={favs.services.has(s.id)} />
          ))}
        </div>
      ) : (
        <EmptyState icon={Store} title={t.services.marketplaceEmpty} />
      )}
      <Pagination page={result.page} totalPages={result.totalPages} basePath="/marketplace" params={sp} />
    </div>
  );
}
