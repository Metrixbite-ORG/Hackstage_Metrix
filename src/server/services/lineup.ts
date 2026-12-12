import "server-only";
import { unavailableTalentIds } from "./availability";
import { t } from "@/lib/i18n";
import { z } from "zod";
import { db } from "@/lib/db";
import { runAI, userData } from "@/server/ai/run";
import { getTaxonomyIndex, taxonomyPrompt, topSlugFor, validSlugs } from "@/server/matching/taxonomy-index";
import { detectBudgetRon, detectSlugs, keywords } from "@/server/matching/text";
import { matchTalents } from "@/server/matching/talent-finder";
import { getTalentCardsByIds, type TalentCardData } from "./talent-queries";
import { computeLineupTotals, fitToBudget, type CostKind } from "./lineup-math";

const lineupPlanSchema = z.object({
  positions: z
    .array(
      z.object({
        label: z.string().max(80).describe("Numele poziției în română, ex. „Muzică live la cină”"),
        categorySlugs: z.array(z.string()).max(3),
        genreSlugs: z.array(z.string()).max(3),
        keywords: z.array(z.string()).max(5),
        reason: z.string().max(200).describe("De ce este necesară această poziție"),
      }),
    )
    .min(1)
    .max(8),
  budgetRon: z.number().nullable().describe("Bugetul total doar dacă este menționat explicit"),
  atmosphere: z.array(z.string()).max(5),
});

const UNAVAILABLE_REASON = t.calendar.lineupBusy;
const AVAILABLE_REASON = t.calendar.lineupFree;

export type LineupCandidate = {
  talent: TalentCardData;
  score: number;
  reasons: string[];
  costKind: CostKind;
  costMinor: number | null;
  /** The artist's calendar shows them busy on the event dates (ranked last, never auto-selected). */
  unavailable?: boolean;
};

export type LineupPosition = {
  label: string;
  categorySlug: string | null;
  reason: string;
  selected: LineupCandidate | null;
  candidates: LineupCandidate[];
};

function fallbackPlan(brief: string) {
  const slugs = detectSlugs(brief);
  const subs = slugs.filter((s) => !s.startsWith("genre-"));
  const genres = slugs.filter((s) => s.startsWith("genre-"));
  return {
    positions: (subs.length ? subs : ["live-performers"]).slice(0, 6).map((s) => ({
      label: s,
      categorySlugs: [s],
      genreSlugs: ["bands", "singers", "live-performers", "instrumentalists"].includes(s) ? genres : [],
      keywords: [],
      reason: "",
    })),
    budgetRon: detectBudgetRon(brief),
    atmosphere: keywords(brief, 4),
  };
}

/** Price shown for a candidate: starting price of their relevant published services. */
function costFor(services: { basePriceMinor: number | null; category: { slug: string; parent: { slug: string } | null } | null }[], categorySlug: string | null): { costKind: CostKind; costMinor: number | null } {
  const relevant = services.filter((s) => s.basePriceMinor != null && (!categorySlug || s.category?.slug === categorySlug || s.category?.parent?.slug === categorySlug));
  const pool = relevant.length ? relevant : services.filter((s) => s.basePriceMinor != null);
  if (!pool.length) return { costKind: "UNKNOWN", costMinor: null };
  return { costKind: "STARTING_PRICE", costMinor: Math.min(...pool.map((s) => s.basePriceMinor!)) };
}

export async function buildLineup(opts: { userId: string; brief: string; budgetMinor: number | null; city: string | null; dates?: { start: Date; end: Date } | null }) {
  const index = await getTaxonomyIndex();
  const plan = await runAI({
    feature: "lineup_builder",
    userId: opts.userId,
    schema: lineupPlanSchema,
    system: `Ești un planificator de divertisment pentru evenimente. Din descrierea evenimentului identifici pozițiile de talent necesare (ex. muzică live, DJ, fotograf, videograf, pictor live, prezentator).
Nu propui artiști concreți și nu calculezi costuri - acestea sunt calculate de aplicație din date reale.
Folosește DOAR slug-uri din listă. Maximum 6 poziții relevante.
${taxonomyPrompt(index)}`,
    prompt: userData("eveniment", opts.brief, 3000),
    maxTokens: 1200,
    fallback: () => fallbackPlan(opts.brief),
  });

  const budgetMinor = opts.budgetMinor ?? (plan.data.budgetRon ? Math.round(plan.data.budgetRon * 100) : null);
  const used = new Set<string>();
  const raw: LineupPosition[] = [];

  for (const pos of plan.data.positions) {
    const cats = validSlugs(index, pos.categorySlugs, ["CATEGORY", "SUBCATEGORY"]);
    const genres = validSlugs(index, pos.genreSlugs, ["GENRE"]);
    if (!cats.length && !genres.length) continue;
    const tops = [...new Set(cats.map((s) => topSlugFor(index, s)).filter((v): v is string => !!v))];
    const matches = await matchTalents(
      { categorySlugs: cats, topCategorySlugs: tops, genreSlugs: genres, skillNames: [], city: opts.city, remote: false, maxBudgetMinor: null, keywords: [...pos.keywords, ...plan.data.atmosphere].slice(0, 6) },
      { index, limit: 10, excludeUserId: opts.userId },
    );
    // One artist per position; avoid assigning the same person twice.
    const fresh = matches.filter((m) => !used.has(m.talentProfileId)).slice(0, 4);
    const services = await db.service.findMany({
      where: { talentProfileId: { in: fresh.map((m) => m.talentProfileId) }, status: "PUBLISHED" },
      select: { talentProfileId: true, basePriceMinor: true, category: { select: { slug: true, parent: { select: { slug: true } } } } },
    });
    const cards = await getTalentCardsByIds(fresh.map((m) => m.talentProfileId));
    const busy = opts.dates ? await unavailableTalentIds(fresh.map((m) => m.talentProfileId), opts.dates.start, opts.dates.end) : new Set<string>();
    const byId = new Map(cards.map((c) => [c.id, c]));
    const candidates: LineupCandidate[] = fresh
      .filter((m) => byId.has(m.talentProfileId))
      .map((m) => ({
        talent: byId.get(m.talentProfileId)!,
        score: m.score,
        reasons: busy.has(m.talentProfileId) ? [UNAVAILABLE_REASON, ...m.reasons.slice(0, 2)] : opts.dates ? [...m.reasons.slice(0, 2), AVAILABLE_REASON] : m.reasons.slice(0, 3),
        unavailable: busy.has(m.talentProfileId),
        ...costFor(services.filter((s) => s.talentProfileId === m.talentProfileId), cats[0] ?? null),
      }))
      // Available artists first; busy ones stay visible as alternatives.
      .sort((a, b) => Number(a.unavailable) - Number(b.unavailable));
    const pick = candidates.find((c) => !c.unavailable) ?? null;
    if (pick) used.add(pick.talent.id);
    const label = index.bySlug.get(pos.label)?.name ?? pos.label;
    raw.push({ label, categorySlug: cats[0] ?? null, reason: pos.reason, selected: pick, candidates });
  }

  const fitted = fitToBudget(raw.map((p) => ({ selected: p.selected, candidates: p.candidates })), budgetMinor);
  const positions = raw.map((p, i) => ({ ...p, selected: fitted[i]!.selected }));
  const totals = computeLineupTotals(
    positions.map((p) => ({ filled: !!p.selected, costKind: p.selected?.costKind ?? "UNKNOWN", costMinor: p.selected?.costMinor ?? null })),
    budgetMinor,
  );
  return { source: plan.source, reason: plan.reason, budgetMinor, positions, totals };
}
