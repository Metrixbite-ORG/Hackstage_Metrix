import Link from "next/link";
import { SlidersHorizontal, Users } from "lucide-react";
import { t, plural } from "@/lib/i18n";
import { getCurrentUser } from "@/lib/auth/session";
import { getFavoriteSets, getTalentCities, getTaxonomy, searchTalents, type TalentFilters } from "@/server/services/talent-queries";
import { TalentCard, TalentGrid } from "@/features/talent/talent-card";
import { AISearchPanel } from "@/features/talent/ai-search-panel";
import { EmptyState, PageHeader, Pagination } from "@/components/shared";
import { Button } from "@/components/ui/button";
import { Checkbox, Field, Input, Select } from "@/components/ui/input";

export type DiscoverySearchParams = Record<string, string | undefined>;

/** Shared artist discovery (filters + AI search), rendered on the public site and inside workspaces. */
export async function TalentDiscovery({ sp, basePath, className = "container-page py-10" }: { sp: DiscoverySearchParams; basePath: string; className?: string }) {
  const filters: TalentFilters = {
    q: sp.q || undefined,
    category: sp.category || undefined,
    genre: sp.genre || undefined,
    city: sp.city || undefined,
    maxBudget: sp.maxBudget ? Number(sp.maxBudget) || undefined : undefined,
    remote: sp.remote === "1",
    travel: sp.travel === "1",
    emerging: sp.emerging === "1",
    availableOn: sp.date && /^\d{4}-\d{2}-\d{2}$/.test(sp.date) ? sp.date : undefined,
    sort: sp.sort === "newest" ? "newest" : "recent",
    page: Number(sp.page) || 1,
  };
  const user = await getCurrentUser();
  const [result, taxonomy, cities, favs] = await Promise.all([
    searchTalents(filters),
    getTaxonomy(),
    getTalentCities(),
    getFavoriteSets(user?.id),
  ]);

  return (
    <div className={className}>
      <PageHeader title={t.talent.discoverTitle} subtitle={t.talent.discoverSubtitle} />
      <AISearchPanel autoFocus={sp.ai === "1"} />

      <div className="mt-10 grid grid-cols-1 gap-8 lg:grid-cols-[260px_1fr]">
        <aside>
          <form
            className="flex flex-col gap-4 rounded-card border border-line bg-surface p-5 lg:sticky lg:top-24 lg:max-h-[calc(100dvh-7rem)] lg:overflow-y-auto lg:pb-0"
            action={basePath}
          >
            <p className="flex items-center gap-2 font-bold">
              <SlidersHorizontal className="size-4" /> {t.talent.filters.title}
            </p>
            <Field label={t.talent.filters.query} htmlFor="q">
              <Input id="q" name="q" defaultValue={filters.q} placeholder={t.talent.filters.queryPlaceholder} />
            </Field>
            <Field label={t.talent.filters.category} htmlFor="category">
              <Select id="category" name="category" defaultValue={filters.category ?? ""}>
                <option value="">{t.common.all}</option>
                {taxonomy.top.map((c) => (
                  <optgroup key={c.id} label={c.name}>
                    <option value={c.slug}>{c.name} - {t.common.all.toLowerCase()}</option>
                    {taxonomy.sub
                      .filter((s) => s.parentId === c.id)
                      .map((s) => (
                        <option key={s.id} value={s.slug}>
                          {s.name}
                        </option>
                      ))}
                  </optgroup>
                ))}
              </Select>
            </Field>
            <Field label={t.talent.filters.genre} htmlFor="genre">
              <Select id="genre" name="genre" defaultValue={filters.genre ?? ""}>
                <option value="">{t.common.all}</option>
                {taxonomy.genres.map((g) => (
                  <option key={g.id} value={g.slug}>
                    {g.name}
                  </option>
                ))}
              </Select>
            </Field>
            <Field label={t.talent.filters.city} htmlFor="city">
              <Select id="city" name="city" defaultValue={filters.city ?? ""}>
                <option value="">{t.talent.filters.anyCity}</option>
                {cities.map((c) => (
                  <option key={c} value={c}>
                    {c}
                  </option>
                ))}
              </Select>
            </Field>
            <Field label={t.talent.filters.availableOn} htmlFor="date" hint={t.talent.filters.availableOnHint}>
              <Input id="date" name="date" type="date" defaultValue={filters.availableOn} />
            </Field>
            <Field label={t.talent.filters.maxBudget} htmlFor="maxBudget">
              <Input id="maxBudget" name="maxBudget" type="number" min={0} step="any" defaultValue={filters.maxBudget} />
            </Field>
            <div className="flex flex-col gap-2.5">
              <Checkbox name="remote" value="1" defaultChecked={filters.remote} label={t.talent.filters.remote} />
              <Checkbox name="travel" value="1" defaultChecked={filters.travel} label={t.talent.filters.travel} />
              <Checkbox name="emerging" value="1" defaultChecked={filters.emerging} label={t.talent.filters.emerging} />
            </div>
            <Field label={t.talent.filters.sort} htmlFor="sort">
              <Select id="sort" name="sort" defaultValue={filters.sort}>
                <option value="recent">{t.talent.filters.sortRecent}</option>
                <option value="newest">{t.talent.filters.sortNewest}</option>
              </Select>
            </Field>
            <div className="flex gap-2 bg-surface lg:sticky lg:bottom-0 lg:-mx-5 lg:border-t lg:border-line lg:px-5 lg:py-4">
              <Button type="submit" className="flex-1">
                {t.talent.filters.apply}
              </Button>
              <Button asChild variant="ghost">
                <Link href={basePath}>{t.common.reset}</Link>
              </Button>
            </div>
          </form>
        </aside>

        <div>
          <p className="mb-4 text-sm font-semibold text-ink-muted">{plural(result.total, t.talent.resultsCount)}</p>
          {result.items.length ? (
            <TalentGrid withSidebar>
              {result.items.map((tal) => (
                <TalentCard key={tal.id} talent={tal} favorited={favs.talents.has(tal.id)} />
              ))}
            </TalentGrid>
          ) : (
            <EmptyState icon={Users} title={t.talent.noResults} />
          )}
          <Pagination page={result.page} totalPages={result.totalPages} basePath={basePath} params={sp} />
        </div>
      </div>
    </div>
  );
}
