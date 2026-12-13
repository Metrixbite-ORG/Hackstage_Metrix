import "server-only";
import { z } from "zod";
import { db } from "@/lib/db";
import { runAI, userData } from "@/server/ai/run";
import { unavailableTalentIds } from "@/server/services/availability";
import { getTaxonomyIndex } from "./taxonomy-index";
import { scoreOpportunity } from "./scoring";
import { opportunityFacts, opportunityFactsInclude, talentFacts, talentFactsInclude } from "./facts";

const summarySchema = z.object({
  summary: z.string().max(700),
  shortlistIds: z.array(z.string()).max(10).describe("Maximum 3 application ids worth a closer look"),
});

/**
 * Ranks active applicants with the shared deterministic scorer (+ calendar check) and lets the LLM phrase a short,
 * human-review summary. Nobody is rejected or moved automatically; ids suggested by the AI are validated.
 */
export async function compareApplicants(opportunityId: string, userId: string) {
  const index = await getTaxonomyIndex();
  const opportunity = await db.opportunity.findUniqueOrThrow({ where: { id: opportunityId }, include: opportunityFactsInclude });
  const applications = await db.application.findMany({
    where: { opportunityId, status: { in: ["SUBMITTED", "UNDER_REVIEW", "SHORTLISTED", "NEGOTIATION"] } },
    include: { talentProfile: { include: talentFactsInclude } },
    take: 40,
  });
  const name = (slug: string) => index.bySlug.get(slug)?.name ?? slug;
  const facts = opportunityFacts(opportunity);
  const busy = opportunity.startDate
    ? await unavailableTalentIds(applications.map((a) => a.talentProfileId), opportunity.startDate, opportunity.endDate ?? opportunity.startDate)
    : new Set<string>();
  const ranked = applications
    .map((a) => {
      const m = scoreOpportunity(talentFacts(a.talentProfile), facts, name);
      return {
        applicationId: a.id,
        talentName: a.talentProfile.displayName,
        slug: a.talentProfile.slug,
        score: m.score,
        reasons: m.reasons.slice(0, 3),
        cautions: [...(busy.has(a.talentProfileId) ? ["Ocupat în calendar la data gig-ului"] : []), ...m.cautions].slice(0, 3),
        proposedPriceMinor: a.proposedPriceMinor,
      };
    })
    .sort((a, b) => b.score - a.score);

  if (!ranked.length) return { source: "fallback" as const, reason: undefined, ranked, summary: "", shortlist: [] as string[] };

  const lines = ranked
    .map((r) => `- id=${r.applicationId} | ${r.talentName} | compatibilitate ${r.score}% | motive: ${r.reasons.join("; ") || "-"} | atenționări: ${r.cautions.join("; ") || "-"}`)
    .join("\n");
  const fallback = () => ({
    summary: `Am ordonat ${ranked.length} aplicări după compatibilitatea estimată. Primele merită analizate în detaliu; decizia finală îți aparține.`,
    shortlistIds: ranked.slice(0, 3).map((r) => r.applicationId),
  });
  const ai = await runAI({
    feature: "applicant_compare",
    userId,
    schema: summarySchema,
    system: `Ajuți un organizator să compare aplicanții la o oportunitate. Primești scoruri și motive calculate de aplicație.
Scrie un rezumat scurt (2-4 propoziții, în română) și alege cel mult 3 aplicări care merită o analiză mai atentă. Nu respinge pe nimeni, nu schimba scorurile și nu inventa informații.`,
    prompt: `${userData("oportunitate", `${opportunity.title}\n${opportunity.description.slice(0, 800)}`, 1200)}\n${userData("aplicanti", lines, 4000)}`,
    maxTokens: 700,
    fallback,
  });
  const valid = new Set(ranked.map((r) => r.applicationId));
  const shortlist = ai.data.shortlistIds.filter((id) => valid.has(id)).slice(0, 3);
  return { source: ai.source, reason: ai.reason, ranked, summary: ai.data.summary, shortlist: shortlist.length ? shortlist : fallback().shortlistIds };
}
