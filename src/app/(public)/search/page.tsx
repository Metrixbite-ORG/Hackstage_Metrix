import type { Metadata } from "next";
import Link from "next/link";
import { SearchX, SlidersHorizontal } from "lucide-react";
import { fmt, t } from "@/lib/i18n";
import { formatMoney } from "@/lib/format";
import { cn } from "@/lib/utils";
import { getCurrentUser } from "@/lib/auth/session";
import { aiTalentSearch, fallbackTalentQuery } from "@/server/matching/talent-finder";
import { detectBudgetRon, detectCity, detectSlugs } from "@/server/matching/text";
import { getFavoriteSets, getTalentCardsByIds, getTaxonomy, searchTalents } from "@/server/services/talent-queries";
import { getLikedPostIds, searchPosts, searchServices } from "@/server/services/content-queries";
import { searchOpportunities } from "@/server/services/opportunity-queries";
import { Badge } from "@/components/ui/primitives";
import { EmptyState, Notice, SectionHeader } from "@/components/shared";
import { SearchBox } from "@/components/layout/header-bar";
import { TalentCard, TalentGrid } from "@/features/talent/talent-card";
import { ServiceCard } from "@/features/services/service-card";
import { OpportunityCard } from "@/features/opportunities/opportunity-card";
import { PostCard } from "@/features/social/post-card";

export const metadata: Metadata = { title: t.search.title };
export const dynamic = "force-dynamic";

const TABS = ["all", "artists", "services", "opportunities", "posts"] as const;
type Tab = (typeof TABS)[number];

/** Natural-language requests (several words, a budget, a city or a known role) trigger smart matching automatically. */
function isNaturalLanguage(q: string) {
  return q.trim().split(/\s+/).length >= 3 || detectBudgetRon(q) != null || detectCity(q) != null || detectSlugs(q).length > 0;
}

export default async function SearchPage({ searchParams }: { searchParams: Promise<{ q?: string; tab?: string }> }) {
  const sp = await searchParams;
  const q = (sp.q ?? "").trim().slice(0, 300);
  const tab: Tab = TABS.includes(sp.tab as Tab) ? (sp.tab as Tab) : "all";
  const user = await getCurrentUser();
  const taxonomy = await getTaxonomy();

  if (!q) {
    return (
      <div className="mx-auto max-w-3xl px-4 py-12 sm:px-6">
        <h1 className="text-3xl font-extrabold tracking-tight">{t.search.emptyTitle}</h1>
        <p className="mt-2 text-ink-muted">{t.search.emptyBody}</p>
        <SearchBox large autoFocus className="mt-6" />
        <div className="mt-4 flex flex-wrap gap-2">
          {t.feed.examples.map((ex) => (
            <Link key={ex} href={`/search?q=${encodeURIComponent(ex)}`} className="rounded-full border border-brand-200 bg-surface px-3 py-1.5 text-xs font-medium text-brand-800 hover:bg-brand-100">
              {ex}
            </Link>
          ))}
        </div>
        <div className="mt-10 flex flex-wrap gap-2">
          {taxonomy.top.map((c) => (
            <Link key={c.id} href={`/talent?category=${c.slug}`} className="rounded-full bg-muted px-3.5 py-1.5 text-sm font-semibold text-ink-soft hover:bg-brand-50 hover:text-brand-700">
              {c.name}
            </Link>
          ))}
        </div>
      </div>
    );
  }

  const natural = isNaturalLanguage(q);
  // In natural-language mode, services/opportunities are filtered by the detected role instead of the full sentence.
  const parsed = fallbackTalentQuery(q);
  const roleSlug = parsed.categorySlugs[0];
  const keywordFilter = natural && roleSlug ? { category: roleSlug } : { q };
  const want = (x: Tab) => tab === "all" || tab === x;

  const [smart, keywordTalents, services, opportunities, posts, favs] = await Promise.all([
    natural && want("artists") ? aiTalentSearch(q, user?.id ?? null) : Promise.resolve(null),
    !natural && want("artists") ? searchTalents({ q }) : Promise.resolve(null),
    want("services") ? searchServices({ ...keywordFilter, ...(natural && parsed.maxBudgetRon ? { maxPrice: parsed.maxBudgetRon } : {}) }) : Promise.resolve(null),
    want("opportunities") ? searchOpportunities({ ...keywordFilter, ...(natural && parsed.city ? { city: parsed.city } : {}) }) : Promise.resolve(null),
    want("posts") ? searchPosts(natural && roleSlug ? (parsed.keywords[0] ?? q) : q, tab === "posts" ? 18 : 6) : Promise.resolve([]),
    getFavoriteSets(user?.id),
  ]);
  const smartCards = smart ? await getTalentCardsByIds(smart.matches.slice(0, tab === "all" ? 6 : 12).map((m) => m.talentProfileId)) : [];
  const liked = await getLikedPostIds(user?.id, posts.map((p) => p.id));
  const limit = (n: number) => (tab === "all" ? n : undefined);

  const chips = smart
    ? [
        ...smart.criteria.categories,
        ...smart.criteria.genres,
        smart.criteria.city,
        smart.criteria.maxBudgetMinor != null ? `≤ ${formatMoney(smart.criteria.maxBudgetMinor)}` : null,
        smart.criteria.recurrence,
      ].filter((v): v is string => !!v)
    : [];
  const anything =
    smartCards.length || keywordTalents?.items.length || services?.items.length || opportunities?.items.length || posts.length;
  const tabHref = (x: Tab) => `/search?q=${encodeURIComponent(q)}${x === "all" ? "" : `&tab=${x}`}`;

  return (
    <div className="mx-auto w-full max-w-[1240px] px-4 py-6 sm:px-6">
      <SearchBox large className="max-w-3xl md:hidden" />
      <div className="mt-5 flex flex-wrap items-center justify-between gap-3">
        <h1 className="text-xl font-extrabold">{fmt(t.search.resultsFor, { q })}</h1>
        <Link href={`/talent?q=${encodeURIComponent(natural ? "" : q)}`} className="flex items-center gap-1.5 text-sm font-semibold text-brand-700 hover:underline">
          <SlidersHorizontal className="size-4" /> {t.search.advanced}
        </Link>
      </div>
      <nav className="mt-4 flex gap-1 overflow-x-auto border-b border-line" aria-label={t.search.title}>
        {TABS.map((x) => (
          <Link
            key={x}
            href={tabHref(x)}
            aria-current={tab === x ? "page" : undefined}
            className={cn("shrink-0 border-b-2 px-4 py-2.5 text-sm font-semibold", tab === x ? "border-ink text-ink" : "border-transparent text-ink-muted hover:text-ink")}
          >
            {t.search.tabs[x]}
          </Link>
        ))}
      </nav>

      <div className="mt-8 space-y-12">
        {smart && (
          <section>
            <SectionHeader title={t.search.smart} href={tab === "all" ? tabHref("artists") : undefined} linkLabel={t.search.seeAll} />
            <Notice tone={smart.source === "ai" ? "ai" : "neutral"} className="mb-4">
              {smart.source === "ai" ? t.aiSearch.aiNotice : smart.reason === "guest" ? t.search.smartGuest : t.aiSearch.fallbackNotice}
            </Notice>
            {chips.length > 0 && (
              <div className="mb-4 flex flex-wrap items-center gap-2">
                <span className="text-sm font-semibold text-ink-soft">{t.aiSearch.understood}</span>
                {chips.map((c) => (
                  <Badge key={c} tone="brand">
                    {c}
                  </Badge>
                ))}
              </div>
            )}
            {smartCards.length ? (
              <>
                <TalentGrid>
                  {smartCards.map((c) => {
                    const m = smart.matches.find((x) => x.talentProfileId === c.id)!;
                    return <TalentCard key={c.id} talent={c} favorited={favs.talents.has(c.id)} match={{ score: m.score, reasons: m.reasons.length ? m.reasons : m.cautions.slice(0, 1) }} />;
                  })}
                </TalentGrid>
                <p className="mt-3 text-xs text-ink-muted">{t.aiSearch.matchDisclaimer}</p>
              </>
            ) : (
              <p className="text-sm text-ink-muted">{t.aiSearch.noMatches}</p>
            )}
          </section>
        )}

        {keywordTalents && keywordTalents.items.length > 0 && (
          <section>
            <SectionHeader title={t.search.tabs.artists} href={tab === "all" ? tabHref("artists") : `/talent?q=${encodeURIComponent(q)}`} linkLabel={t.search.seeAll} />
            <TalentGrid>
              {keywordTalents.items.slice(0, limit(4)).map((c) => (
                <TalentCard key={c.id} talent={c} favorited={favs.talents.has(c.id)} />
              ))}
            </TalentGrid>
          </section>
        )}

        {services && services.items.length > 0 && (
          <section>
            <SectionHeader title={t.search.tabs.services} href={tab === "all" ? tabHref("services") : undefined} linkLabel={t.search.seeAll} />
            <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
              {services.items.slice(0, limit(4)).map((s) => (
                <ServiceCard key={s.id} service={s} favorited={favs.services.has(s.id)} />
              ))}
            </div>
          </section>
        )}

        {opportunities && opportunities.items.length > 0 && (
          <section>
            <SectionHeader title={t.search.tabs.opportunities} href={tab === "all" ? tabHref("opportunities") : undefined} linkLabel={t.search.seeAll} />
            <div className="grid gap-4 lg:grid-cols-2">
              {opportunities.items.slice(0, limit(4)).map((o) => (
                <OpportunityCard key={o.id} opportunity={o} />
              ))}
            </div>
          </section>
        )}

        {posts.length > 0 && (
          <section>
            <SectionHeader title={t.search.tabs.posts} href={tab === "all" ? tabHref("posts") : undefined} linkLabel={t.search.seeAll} />
            <div className="columns-1 gap-5 space-y-5 sm:columns-2 lg:columns-3">
              {posts.slice(0, limit(3)).map((p) => (
                <PostCard key={p.id} post={p} liked={liked.has(p.id)} />
              ))}
            </div>
          </section>
        )}

        {!anything && <EmptyState icon={SearchX} title={t.search.noResults} />}
      </div>
    </div>
  );
}
