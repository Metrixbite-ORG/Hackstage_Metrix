import "server-only";
import { z } from "zod";
import { db } from "@/lib/db";
import { runAI, userData } from "@/server/ai/run";
import { availabilityConflict } from "@/server/services/availability";
import { getTaxonomyIndex } from "./taxonomy-index";
import { extractTalentQuery, toRequirements } from "./talent-finder";
import { scoreTalent } from "./scoring";
import { talentFacts, talentFactsInclude } from "./facts";

const explanationSchema = z.object({
  summary: z.string().max(500),
  questions: z.array(z.string().max(200)).max(6).describe("Maximum 3"),
});

/**
 * "Is this artist a fit for my event?" - deterministic score (same scorer as search), calendar check and
 * a matching published service computed in code; the LLM only phrases a short explanation and questions.
 */
export async function checkTalentFit(opts: { talentProfileId: string; text: string; date: string | null; userId: string | null }) {
  const index = await getTaxonomyIndex();
  const profile = await db.talentProfile.findFirst({
    where: { id: opts.talentProfileId, isPublished: true },
    include: { ...talentFactsInclude, services: { where: { status: "PUBLISHED" }, select: { id: true, title: true, basePriceMinor: true, currency: true, category: { select: { slug: true, parent: { select: { slug: true } } } } } } },
  });
  if (!profile) return null;
  const extraction = await extractTalentQuery(opts.text, opts.userId, index);
  const req = toRequirements(extraction.data, index);
  const name = (slug: string) => index.bySlug.get(slug)?.name ?? slug;
  const match = scoreTalent(talentFacts(profile), req, name);

  const availability = opts.date ? await availabilityConflict(profile.id, new Date(`${opts.date}T12:00:00Z`)) : null;

  // Service suggestion: a published service in a requested area, within budget when one is known.
  const wanted = new Set([...req.categorySlugs, ...req.topCategorySlugs]);
  const inArea = profile.services.filter((s) => !wanted.size || (s.category && (wanted.has(s.category.slug) || (s.category.parent && wanted.has(s.category.parent.slug)))));
  const affordable = (req.maxBudgetMinor != null ? inArea.filter((s) => s.basePriceMinor == null || s.basePriceMinor <= req.maxBudgetMinor!) : inArea).sort(
    (a, b) => (a.basePriceMinor ?? Infinity) - (b.basePriceMinor ?? Infinity),
  );
  const service = affordable[0] ?? null;

  const facts = [
    `Artist: ${profile.displayName}`,
    profile.headline && `Titlu: ${profile.headline}`,
    `Compatibilitate estimată (calculată de aplicație): ${match.score}%`,
    match.reasons.length && `Motive: ${match.reasons.join("; ")}`,
    match.cautions.length && `Atenționări: ${match.cautions.join("; ")}`,
    availability && `Calendar: ${availability === "unavailable" ? "data este marcată indisponibilă" : "artistul are deja o colaborare confirmată la această dată"}`,
    service && `Serviciu potrivit: ${service.title}`,
  ]
    .filter(Boolean)
    .join("\n");

  const fallback = () => ({
    summary:
      match.score >= 70
        ? `${profile.displayName} pare o alegere potrivită pentru ce descrii (${match.score}% compatibilitate estimată).`
        : match.score >= 45
          ? `${profile.displayName} se potrivește parțial cu cerința ta (${match.score}% compatibilitate estimată). Verifică detaliile direct cu artistul.`
          : `Potrivirea pare redusă (${match.score}% compatibilitate estimată). Poți căuta și alți artiști potriviți.`,
    questions: ["Ești disponibil la data evenimentului?", "Ce include oferta și cât durează prestația?", "Ai nevoie de echipament sau condiții tehnice speciale?"],
  });

  const explanation = !opts.userId
    ? { data: fallback(), source: "fallback" as const, reason: "guest" as const }
    : await runAI({
        feature: "fit_check",
        userId: opts.userId,
        schema: explanationSchema,
        system: `Explici pe scurt (2-3 propoziții, în română) cât de potrivit este un artist pentru evenimentul descris de un client, pe baza faptelor calculate de aplicație.
Nu schimba procentul, nu inventa disponibilitate, prețuri sau experiență. Adaugă 2-3 întrebări utile pe care clientul le poate pune artistului.`,
        prompt: `${userData("fapte", facts, 2000)}\n${userData("eveniment", opts.text, 1500)}`,
        maxTokens: 600,
        fallback,
      });

  return {
    source: explanation.source,
    reason: explanation.reason,
    score: match.score,
    reasons: match.reasons.slice(0, 4),
    cautions: match.cautions.slice(0, 3),
    availability,
    service: service ? { id: service.id, title: service.title, priceMinor: service.basePriceMinor, currency: service.currency } : null,
    summary: explanation.data.summary,
    questions: explanation.data.questions.slice(0, 3),
  };
}
