import "server-only";
import { db } from "@/lib/db";
import { fmt, t } from "@/lib/i18n";
import { notify } from "@/server/services/notifications";
import { publicOpportunityWhere } from "@/server/services/opportunity-queries";
import { getTaxonomyIndex } from "./taxonomy-index";
import { opportunityFacts, opportunityFactsInclude, talentFacts, talentFactsInclude } from "./facts";
import { scoreOpportunity } from "./scoring";

/**
 * Talent → opportunity matching (AI Gig Finder). Returns only real published opportunities,
 * excluding ones the talent's own account publishes. Never applies on the talent's behalf.
 */
export async function findGigsForTalent(talentProfileId: string, limit = 12) {
  const [profile, index] = await Promise.all([
    db.talentProfile.findUniqueOrThrow({ where: { id: talentProfileId }, include: talentFactsInclude }),
    getTaxonomyIndex(),
  ]);
  const memberships = await db.organizationMember.findMany({ where: { userId: profile.userId }, select: { organizationId: true } });
  const candidates = await db.opportunity.findMany({
    where: {
      AND: [
        publicOpportunityWhere(),
        { createdById: { not: profile.userId } },
        { OR: [{ organizationId: null }, { organizationId: { notIn: memberships.map((m) => m.organizationId) } }] },
      ],
    },
    include: opportunityFactsInclude,
    take: 300,
  });
  const facts = talentFacts(profile);
  const name = (slug: string) => index.bySlug.get(slug)?.name ?? slug;
  return candidates
    .map((o) => ({ opportunityId: o.id, ...scoreOpportunity(facts, opportunityFacts(o), name) }))
    .sort((a, b) => b.score - a.score)
    .slice(0, limit);
}

/**
 * Notifies opted-in talents for whom a newly published opportunity is a strong match.
 * Deduplicated per (opportunity, talent); never applies on anyone's behalf.
 */
export async function notifyMatchingTalents(opportunityId: string, opts: { minScore?: number; limit?: number } = {}) {
  const opp = await db.opportunity.findUnique({ where: { id: opportunityId }, include: opportunityFactsInclude });
  if (!opp || opp.status !== "PUBLISHED") return 0;
  const memberIds = opp.organizationId
    ? (await db.organizationMember.findMany({ where: { organizationId: opp.organizationId }, select: { userId: true } })).map((m) => m.userId)
    : [];
  const talents = await db.talentProfile.findMany({
    where: {
      isPublished: true,
      userId: { notIn: [opp.createdById, ...memberIds] },
      user: { isSuspended: false, OR: [{ settings: null }, { settings: { notifyNewOpportunities: true } }] },
    },
    include: talentFactsInclude,
    take: 500,
  });
  const facts = opportunityFacts(opp);
  const matches = talents
    .map((p) => ({ p, score: scoreOpportunity(talentFacts(p), facts).score }))
    .filter((m) => m.score >= (opts.minScore ?? 70))
    .sort((a, b) => b.score - a.score)
    .slice(0, opts.limit ?? 15);
  for (const m of matches) {
    await notify(m.p.userId, {
      type: "opportunity.recommended",
      title: fmt(t.gigFinder.notifyTitle, { title: opp.title }),
      body: fmt(t.gigFinder.notifyBody, { score: m.score }),
      link: `/opportunities/${opp.id}`,
      dedupeKey: `opportunity.recommended:${opp.id}:${m.p.id}`,
    });
  }
  return matches.length;
}
