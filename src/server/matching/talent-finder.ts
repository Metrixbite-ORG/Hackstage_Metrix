import "server-only";
import { z } from "zod";
import type { Prisma } from "@/generated/prisma/client";
import { db } from "@/lib/db";
import { runAI, userData } from "@/server/ai/run";
import { getTaxonomyIndex, taxonomyPrompt, topSlugFor, validSlugs, type TaxonomyIndex } from "./taxonomy-index";
import { detectBudgetRon, detectCity, detectRecurrence, detectRemote, detectSlugs, keywords } from "./text";
import { scoreTalent, type TalentRequirements } from "./scoring";
import { talentFacts, talentFactsInclude } from "./facts";

export const talentQuerySchema = z.object({
  categorySlugs: z.array(z.string()).max(6).describe("Subcategorii sau categorii din lista dată"),
  genreSlugs: z.array(z.string()).max(4).describe("Genuri din lista dată"),
  skills: z.array(z.string()).max(8).describe("Abilități cerute, în română"),
  city: z.string().nullable().describe("Orașul, dacă este menționat"),
  maxBudgetRon: z.number().nullable().describe("Bugetul maxim în lei, doar dacă este menționat explicit"),
  remote: z.boolean().describe("true doar dacă se cere explicit colaborare la distanță"),
  recurrence: z.string().nullable(),
  performers: z.number().int().nullable(),
  keywords: z.array(z.string()).max(8).describe("Cuvinte cheie stilistice relevante (ex. atmosferă, stil)"),
  summary: z.string().describe("Rezumat scurt în română al cerinței"),
});

export type TalentQuery = z.infer<typeof talentQuerySchema>;

export function fallbackTalentQuery(text: string): TalentQuery {
  const slugs = detectSlugs(text);
  return {
    categorySlugs: slugs.filter((s) => !s.startsWith("genre-")),
    genreSlugs: slugs.filter((s) => s.startsWith("genre-")),
    skills: [],
    city: detectCity(text),
    maxBudgetRon: detectBudgetRon(text),
    remote: detectRemote(text),
    recurrence: detectRecurrence(text),
    performers: null,
    keywords: keywords(text, 6),
    summary: text.slice(0, 160),
  };
}

export function toRequirements(q: TalentQuery, index: TaxonomyIndex): TalentRequirements {
  const categorySlugs = validSlugs(index, q.categorySlugs, ["CATEGORY", "SUBCATEGORY"]);
  const genreSlugs = validSlugs(index, q.genreSlugs, ["GENRE"]);
  const tops = new Set(categorySlugs.map((s) => topSlugFor(index, s)).filter((v): v is string => !!v));
  // A genre-only request implies music performance.
  if (!categorySlugs.length && genreSlugs.length) tops.add("music-performance");
  return {
    categorySlugs,
    topCategorySlugs: [...tops],
    genreSlugs,
    skillNames: q.skills.slice(0, 8),
    city: q.city,
    remote: q.remote,
    maxBudgetMinor: q.maxBudgetRon != null && q.maxBudgetRon > 0 ? Math.round(q.maxBudgetRon * 100) : null,
    keywords: q.keywords.slice(0, 8),
  };
}

export type TalentMatch = { talentProfileId: string; score: number; reasons: string[]; cautions: string[] };

/** Scores real, published talent profiles against structured requirements. */
export async function matchTalents(req: TalentRequirements, opts: { limit?: number; excludeUserId?: string; index?: TaxonomyIndex } = {}) {
  const index = opts.index ?? (await getTaxonomyIndex());
  const hard: Prisma.TalentProfileWhereInput[] = [{ isPublished: true }, { user: { isSuspended: false } }];
  if (opts.excludeUserId) hard.push({ userId: { not: opts.excludeUserId } });
  const catFilter = [...req.categorySlugs, ...req.topCategorySlugs, ...req.genreSlugs];
  if (catFilter.length) {
    // Hard eligibility: must work in at least one requested area.
    hard.push({ categories: { some: { category: { slug: { in: catFilter } } } } });
  }
  const candidates = await db.talentProfile.findMany({
    where: { AND: hard },
    include: talentFactsInclude,
    take: 300,
  });
  const name = (slug: string) => index.bySlug.get(slug)?.name ?? slug;
  return candidates
    .map((c) => ({ talentProfileId: c.id, ...scoreTalent(talentFacts(c), req, name) }))
    .sort((a, b) => b.score - a.score)
    .slice(0, opts.limit ?? 12);
}

/**
 * Natural-language talent search. Signed-in users get LLM intent extraction (when configured);
 * guests (userId = null) get the deterministic extractor only - no LLM cost, clearly labelled.
 */
/** Intent extraction shared by search and the profile fit check. Guests never trigger an LLM call. */
export async function extractTalentQuery(text: string, userId: string | null, index: TaxonomyIndex) {
  return !userId
    ? { data: fallbackTalentQuery(text), source: "fallback" as const, reason: "guest" as const }
    : await runAI({
        feature: "talent_search",
        userId,
        schema: talentQuerySchema,
        system: `Extragi cerințele structurate dintr-o cerere de căutare a unui artist sau profesionist creativ.
Folosește DOAR slug-uri din lista de mai jos. Dacă nu ești sigur, lasă câmpul gol.
${taxonomyPrompt(index)}`,
        prompt: userData("cerere", text, 1500),
        maxTokens: 700,
        fallback: () => fallbackTalentQuery(text),
      });
}

export async function aiTalentSearch(text: string, userId: string | null) {
  const index = await getTaxonomyIndex();
  const extraction = await extractTalentQuery(text, userId, index);
  const requirements = toRequirements(extraction.data, index);
  const matches = await matchTalents(requirements, { index, excludeUserId: userId ?? undefined });
  const name = (slug: string) => index.bySlug.get(slug)?.name ?? slug;
  return {
    source: extraction.source,
    reason: extraction.reason,
    criteria: {
      categories: requirements.categorySlugs.map(name),
      genres: requirements.genreSlugs.map(name),
      city: requirements.city,
      maxBudgetMinor: requirements.maxBudgetMinor,
      recurrence: extraction.data.recurrence,
      remote: requirements.remote,
      keywords: requirements.keywords,
    },
    matches,
  };
}
