import "server-only";
import { z } from "zod";
import { db } from "@/lib/db";
import { runAI, userData } from "./run";
import { t } from "@/lib/i18n";
import { normalizeText } from "@/server/matching/text";
import { aiTalentSearch } from "@/server/matching/talent-finder";
import { findGigsForTalent } from "@/server/matching/gig-finder";
import { getTalentCardsByIds } from "@/server/services/talent-queries";

/**
 * Global assistant: classifies the request, then delegates to existing tools (matching,
 * drafts, navigation). It never performs binding actions - it returns results and links.
 */
const INTENTS = ["find_talent", "find_gigs", "create_opportunity", "plan_event", "improve_profile", "write_post", "create_service", "bookings", "messages", "help"] as const;
type Intent = (typeof INTENTS)[number];

const intentSchema = z.object({
  intent: z.enum(INTENTS),
  reply: z.string().max(400).describe("Răspuns scurt, prietenos, în română (1-2 propoziții), fără a inventa date"),
  query: z.string().max(500).nullable().describe("Cererea reformulată pentru unealta aleasă, dacă e cazul"),
});

const REPLIES: Record<Intent, string> = t.assistant.replies;

function fallbackIntent(text: string): Intent {
  const n = normalizeText(text);
  if (/line-?up|eveniment|festival|nunta|petrecere/.test(n) && /planific|organiz|line-?up/.test(n)) return "plan_event";
  if (/gig|oportunit|job|aplic|de lucru|angaj(are|ez)? pe mine/.test(n) && /(gaseste|caut|vreau).*(gig|oportunit|job)|oportunitati potrivite|gig-uri/.test(n)) return "find_gigs";
  if (/public|posteaz|anunt (de )?angajare|creeaza (o )?oportunitate|recrut/.test(n)) return "create_opportunity";
  if (/biografi|profil|titlu|imbunat/.test(n)) return "improve_profile";
  if (/postare|post pe|anunt pentru urmaritori/.test(n)) return "write_post";
  if (/serviciu|oferta mea|pachet/.test(n)) return "create_service";
  if (/rezervar|cerer/.test(n)) return "bookings";
  if (/mesaj|conversat/.test(n)) return "messages";
  if (/caut|gasest|vreau|am nevoie|trupa|dj|fotograf|pictor|cantaret|artist/.test(n)) return "find_talent";
  return "help";
}

export type AssistantLink = { label: string; href: string };
export type AssistantItem = { title: string; subtitle: string; href: string; score?: number };

export async function askAssistant(userId: string, text: string) {
  const user = await db.user.findUniqueOrThrow({
    where: { id: userId },
    select: { talentProfile: { select: { id: true } }, memberships: { select: { organizationId: true }, take: 1 } },
  });
  const classified = await runAI({
    feature: "global_assistant",
    userId,
    schema: intentSchema,
    system: `Ești asistentul global RISE. Clasifici cererea utilizatorului într-o intenție și scrii un răspuns scurt.
Intenții: find_talent (caută artiști), find_gigs (artistul caută oportunități pentru el), create_opportunity (vrea să publice un gig/job), plan_event (planificare eveniment/line-up), improve_profile, write_post, create_service, bookings, messages, help.
Nu promite acțiuni pe care nu le poți face; nu trimiți mesaje și nu accepți oferte.`,
    prompt: userData("cerere", text, 1500),
    maxTokens: 400,
    fallback: () => ({ intent: fallbackIntent(text), reply: "", query: text }),
  });
  const intent = classified.data.intent;
  const reply = classified.data.reply || REPLIES[intent];
  const query = classified.data.query || text;
  const links: AssistantLink[] = [];
  const items: AssistantItem[] = [];
  const orgId = user.memberships[0]?.organizationId;

  switch (intent) {
    case "find_talent": {
      const res = await aiTalentSearch(query, userId);
      const cards = await getTalentCardsByIds(res.matches.slice(0, 4).map((m) => m.talentProfileId));
      for (const c of cards) {
        const m = res.matches.find((x) => x.talentProfileId === c.id)!;
        items.push({ title: c.displayName, subtitle: [c.primaryCategory, c.city].filter(Boolean).join(" · "), href: `/talent/${c.slug}`, score: m.score });
      }
      links.push({ label: t.assistant.links.allResults, href: "/app/discover?ai=1" });
      break;
    }
    case "find_gigs": {
      if (!user.talentProfile) {
        links.push({ label: t.nav.activateTalent, href: "/app/talent/activate" });
        break;
      }
      const matches = await findGigsForTalent(user.talentProfile.id, 4);
      const opps = await db.opportunity.findMany({ where: { id: { in: matches.map((m) => m.opportunityId) } }, select: { id: true, title: true, city: true } });
      for (const m of matches) {
        const o = opps.find((x) => x.id === m.opportunityId);
        if (o) items.push({ title: o.title, subtitle: o.city ?? "", href: `/opportunities/${o.id}`, score: m.score });
      }
      links.push({ label: t.assistant.links.allGigs, href: "/app/talent/opportunities" });
      break;
    }
    case "create_opportunity":
      links.push({ label: t.assistant.links.gigCreator, href: `/app/opportunities/new?brief=${encodeURIComponent(query.slice(0, 600))}` });
      break;
    case "plan_event":
      links.push(orgId ? { label: t.assistant.links.events, href: `/app/organizations/${orgId}/events` } : { label: t.nav.createOrganization, href: "/app/organizations/new" });
      break;
    case "improve_profile":
    case "write_post":
    case "create_service":
      links.push(user.talentProfile ? { label: t.assistant.links.studio, href: "/app/talent/ai-studio" } : { label: t.nav.activateTalent, href: "/app/talent/activate" });
      break;
    case "bookings":
      links.push({ label: t.assistant.links.myBookings, href: "/app/bookings" });
      if (user.talentProfile) links.push({ label: t.assistant.links.receivedBookings, href: "/app/talent/bookings" });
      break;
    case "messages":
      links.push({ label: t.nav.messages, href: "/app/messages" });
      break;
    default:
      links.push({ label: t.nav.discover, href: "/app/discover?ai=1" }, { label: t.dashboard.postGig, href: "/app/opportunities/new" });
  }
  return { source: classified.source, reason: classified.reason, intent, reply, items, links };
}
