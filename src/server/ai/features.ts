import "server-only";
import { z } from "zod";
import { BudgetType, OpportunityType, PricingType, WorkMode } from "@/generated/prisma/enums";
import { runAI, userData } from "./run";
import { getTaxonomyIndex, taxonomyPrompt, validSlugs } from "@/server/matching/taxonomy-index";
import { detectBudgetRon, detectCity, detectRecurrence, detectRemote, detectSlugs } from "@/server/matching/text";

/** Public facts about a talent profile that AI features may use. No private data. */
export type ProfileFacts = {
  displayName: string;
  headline?: string | null;
  bio?: string | null;
  city?: string | null;
  experienceYears?: number | null;
  categories: string[];
  skills: string[];
  achievements?: string | null;
  services?: string[];
};

function factsBlock(p: ProfileFacts) {
  return userData(
    "profil",
    [
      `Nume: ${p.displayName}`,
      p.headline && `Titlu: ${p.headline}`,
      p.city && `Oraș: ${p.city}`,
      p.experienceYears != null && `Ani de experiență declarați: ${p.experienceYears}`,
      p.categories.length && `Categorii: ${p.categories.join(", ")}`,
      p.skills.length && `Abilități: ${p.skills.join(", ")}`,
      p.achievements && `Realizări declarate: ${p.achievements}`,
      p.services?.length && `Servicii: ${p.services.join("; ")}`,
      p.bio && `Biografie actuală: ${p.bio}`,
    ]
      .filter(Boolean)
      .join("\n"),
  );
}

// ───────────────────────── Profile builder ─────────────────────────

export const profileSuggestionSchema = z.object({
  headline: z.string().max(120),
  bio: z.string().max(1500),
  categorySlugs: z.array(z.string()).max(6),
  genreSlugs: z.array(z.string()).max(4),
  skills: z.array(z.string()).max(10),
  services: z.array(z.object({ title: z.string().max(120), description: z.string().max(400) })).max(3),
  portfolioIdeas: z.array(z.string().max(200)).max(4),
  nextSteps: z.array(z.string().max(200)).max(5),
  missingInfo: z.array(z.string().max(200)).max(5),
});
export type ProfileSuggestion = z.infer<typeof profileSuggestionSchema>;

export async function generateProfileSuggestion(userId: string, description: string, displayName: string, materials = "") {
  const index = await getTaxonomyIndex();
  const result = await runAI({
    feature: "profile_builder",
    userId,
    schema: profileSuggestionSchema,
    system: `Construiești sugestii pentru profilul profesional al unui artist pe baza descrierii lui libere.
- headline: titlu profesional scurt (max 90 caractere).
- bio: 2-4 propoziții la persoana I, folosind DOAR faptele din descriere.
- categorySlugs/genreSlugs: doar slug-uri din listă.
- services: servicii posibile deduse din ce face artistul (fără prețuri).
- missingInfo: ce informații importante lipsesc (ex. oraș, ani de experiență, exemple de lucrări).
- Dacă primești și lucrările existente ale artistului, folosește-le ca dovezi pentru stil, categorii și abilități.
${taxonomyPrompt(index)}`,
    prompt: `Numele artistului: ${displayName}\n${userData("descriere", description || "-", 3000)}${materials ? `\n${userData("lucrari_existente", materials, 3000)}` : ""}`,
    maxTokens: 1500,
    fallback: () => fallbackProfile(`${description} ${materials}`.trim(), displayName),
  });
  const data = result.data;
  return {
    ...result,
    data: {
      ...data,
      categorySlugs: validSlugs(index, data.categorySlugs, ["CATEGORY", "SUBCATEGORY"]),
      genreSlugs: validSlugs(index, data.genreSlugs, ["GENRE"]),
    },
  };
}

function fallbackProfile(description: string, displayName: string): ProfileSuggestion {
  const slugs = detectSlugs(description);
  const city = detectCity(description);
  const first = description.split(/(?<=[.!?])\s+/).slice(0, 3).join(" ").trim();
  return {
    headline: "",
    bio: first ? first.slice(0, 600) : "",
    categorySlugs: slugs.filter((s) => !s.startsWith("genre-")),
    genreSlugs: slugs.filter((s) => s.startsWith("genre-")),
    skills: [],
    services: [],
    portfolioIdeas: ["Grupează lucrările în 2-3 colecții tematice", "Evidențiază primele 3 lucrări reprezentative"],
    nextSteps: [
      "Scrie un titlu profesional scurt și clar",
      "Încarcă cel puțin 3 lucrări în portofoliu",
      "Publică un prim serviciu cu preț de pornire",
    ],
    missingInfo: [!city && "Orașul în care activezi", !/\d+\s*(ani|an)\b/.test(description) && "Anii de experiență", `Detalii despre stilul lui ${displayName}`].filter(
      (v): v is string => !!v,
    ),
  };
}

// ───────────────────────── Biography ─────────────────────────

export const bioSchema = z.object({ bio: z.string().max(1500) });

export async function generateBio(userId: string, facts: ProfileFacts, tone: string, extra: string) {
  return runAI({
    feature: "bio_generator",
    userId,
    schema: bioSchema,
    system: `Scrii sau îmbunătățești biografia profesională a unui artist (3-5 propoziții, la persoana I, ton: ${tone}).
Folosește exclusiv faptele din profil și din informațiile suplimentare. Nu adăuga premii, clienți sau ani de experiență nedeclarați.`,
    prompt: `${factsBlock(facts)}\n${extra ? userData("informatii_suplimentare", extra, 1500) : ""}`,
    maxTokens: 800,
    fallback: () => ({ bio: fallbackBio(facts) }),
  });
}

function fallbackBio(f: ProfileFacts) {
  const parts = [
    `Sunt ${f.displayName}${f.categories.length ? `, activez în zona ${f.categories.slice(0, 2).join(" și ").toLowerCase()}` : ""}${f.city ? `, cu bază în ${f.city}` : ""}.`,
    f.experienceYears ? `Am ${f.experienceYears} ani de experiență în proiecte artistice și evenimente.` : "",
    f.skills.length ? `Lucrez cu ${f.skills.slice(0, 4).join(", ").toLowerCase()}.` : "",
    "Îmi place să construiesc împreună cu fiecare client o experiență potrivită contextului și publicului său.",
  ];
  return parts.filter(Boolean).join(" ");
}

// ───────────────────────── Post assistant ─────────────────────────

export const postSchema = z.object({ body: z.string().max(1200), hashtags: z.array(z.string().max(40)).max(6) });

export async function generatePost(userId: string, facts: ProfileFacts, topic: string, tone: string) {
  return runAI({
    feature: "post_assistant",
    userId,
    schema: postSchema,
    system: `Scrii o postare promoțională scurtă (2-4 propoziții, ton: ${tone}) pentru feed-ul RISE al unui artist, plus 3-5 hashtag-uri în română sau neutre. Fără emoji excesive. Nu inventa date, locuri sau colaborări care nu apar în subiect.`,
    prompt: `${factsBlock(facts)}\n${userData("subiect", topic, 800)}`,
    maxTokens: 600,
    fallback: () => ({
      body: `${topic.trim().replace(/\.?$/, ".")} Mulțumesc tuturor celor care îmi urmăresc munca! Pentru colaborări și evenimente, îmi poți trimite o cerere direct pe RISE.`,
      hashtags: ["#RISE", "#artistromân", ...(f(facts.categories[0]) ? [`#${f(facts.categories[0])}`] : [])],
    }),
  });
}
const f = (s?: string) => (s ? s.toLowerCase().normalize("NFD").replace(/[̀-ͯ]/g, "").replace(/[^a-z0-9]/g, "") : "");

// ───────────────────────── Service builder ─────────────────────────

export const serviceDraftSchema = z.object({
  title: z.string().max(120),
  description: z.string().max(1500),
  pricingType: z.enum(PricingType),
  basePriceRon: z.number().nullable().describe("Doar dacă prețul apare explicit în descriere"),
  durationText: z.string().max(120).nullable(),
  deliverables: z.array(z.string().max(160)).max(8),
  cancellationTerms: z.string().max(300).nullable(),
  categorySlug: z.string().nullable(),
  missingInfo: z.array(z.string().max(160)).max(4),
});
export type ServiceDraft = z.infer<typeof serviceDraftSchema>;

export async function generateServiceDraft(userId: string, description: string) {
  const index = await getTaxonomyIndex();
  const result = await runAI({
    feature: "service_builder",
    userId,
    schema: serviceDraftSchema,
    system: `Transformi descrierea unui serviciu creativ într-o ofertă comercială structurată.
Nu inventa prețuri: dacă prețul nu este menționat, basePriceRon = null și pricingType = CUSTOM_QUOTE.
categorySlug: o subcategorie din listă sau null.
${taxonomyPrompt(index)}`,
    prompt: userData("descriere_serviciu", description, 2000),
    maxTokens: 900,
    fallback: (): ServiceDraft => {
      const price = detectBudgetRon(description);
      const sub = detectSlugs(description).find((s) => !s.startsWith("genre-")) ?? null;
      return {
        title: description.split(/[.,\n]/)[0]!.slice(0, 80).trim(),
        description: description.trim().slice(0, 1200),
        pricingType: price ? "FIXED" : "CUSTOM_QUOTE",
        basePriceRon: price,
        durationText: null,
        deliverables: [],
        cancellationTerms: null,
        categorySlug: sub,
        missingInfo: [!price && "Prețul sau intervalul de preț", "Livrabilele concrete", "Durata estimată"].filter((v): v is string => !!v),
      };
    },
  });
  if (result.data.categorySlug && !index.bySlug.has(result.data.categorySlug)) result.data.categorySlug = null;
  // Keep price and pricing type consistent (the form drops the price for CUSTOM_QUOTE).
  if (result.data.basePriceRon != null && result.data.pricingType === "CUSTOM_QUOTE") result.data.pricingType = "FIXED";
  if (result.data.basePriceRon == null && result.data.pricingType !== "CUSTOM_QUOTE") result.data.pricingType = "CUSTOM_QUOTE";
  return result;
}

// ───────────────────────── Portfolio assistant ─────────────────────────

export const portfolioItemSchema = z.object({ title: z.string().max(120), description: z.string().max(600), tags: z.array(z.string().max(40)).max(8) });

export async function generatePortfolioItemText(userId: string, facts: ProfileFacts, item: { title?: string | null; tags: string[] }, context: string) {
  return runAI({
    feature: "portfolio_assistant",
    userId,
    schema: portfolioItemSchema,
    system:
      "Propui un titlu scurt, o descriere de 1-2 propoziții și 4-6 etichete (lowercase, în română) pentru o lucrare din portofoliul unui artist. Folosește doar contextul primit; nu descrie detalii vizuale pe care nu le cunoști.",
    prompt: `${factsBlock(facts)}\n${userData("lucrare", `Titlu actual: ${item.title ?? "-"}\nEtichete: ${item.tags.join(", ")}\nContext: ${context}`, 1200)}`,
    maxTokens: 500,
    fallback: () => ({
      title: item.title || context.split(/[.,\n]/)[0]?.slice(0, 80) || "Lucrare nouă",
      description: context ? context.slice(0, 300) : "",
      tags: [...new Set([...item.tags, ...facts.categories.slice(0, 2).map((c) => c.toLowerCase())])].slice(0, 6),
    }),
  });
}

// ───────────────────────── Career assistant (deterministic first) ─────────────────────────

export const careerSchema = z.object({
  // Lenient maxima (models sometimes return one extra item); trimmed to the UI limits after validation.
  strengths: z.array(z.string().max(200)).max(8).describe("Maximum 4"),
  improvements: z.array(z.string().max(200)).max(8).describe("Maximum 5"),
  nextSteps: z.array(z.string().max(200)).max(8).describe("Maximum 4"),
});

export async function generateCareerAdvice(
  userId: string,
  facts: ProfileFacts,
  stats: { portfolio: number; services: number; posts: number; applications: number; hasAvatar: boolean; published: boolean },
) {
  const fallback = () => {
    const improvements: string[] = [];
    if (!stats.published) improvements.push("Publică profilul ca să apari în căutări.");
    if (!stats.hasAvatar) improvements.push("Adaugă o fotografie de profil clară.");
    if (stats.portfolio < 6) improvements.push(`Ai ${stats.portfolio} lucrări în portofoliu - țintește spre 6-10 lucrări reprezentative.`);
    if (stats.services === 0) improvements.push("Publică primul serviciu, cu un preț de pornire transparent.");
    if (!facts.bio || facts.bio.length < 120) improvements.push("Extinde biografia la 3-5 propoziții concrete.");
    if (stats.posts < 3) improvements.push("Publică regulat postări cu lucrări recente - ajută la descoperire.");
    const strengths: string[] = [];
    if (facts.categories.length) strengths.push(`Profil clar poziționat în ${facts.categories.slice(0, 2).join(", ")}.`);
    if (stats.services > 0) strengths.push("Ai servicii publicate, cu prețuri vizibile.");
    if (stats.portfolio >= 6) strengths.push("Portofoliu consistent.");
    return {
      strengths,
      improvements: improvements.slice(0, 5),
      nextSteps: ["Rulează căutarea de oportunități potrivite din panoul tău", "Aplică la 2-3 oportunități relevante săptămâna aceasta"],
    };
  };
  const result = await runAI({
    feature: "career_assistant",
    userId,
    schema: careerSchema,
    system:
      "Oferi recomandări practice și concrete pentru îmbunătățirea profilului unui artist pe RISE, pe baza datelor reale primite. Nu promite rezultate și nu evalua talentul persoanei.",
    prompt: `${factsBlock(facts)}\nStatistici reale: lucrări portofoliu ${stats.portfolio}, servicii publicate ${stats.services}, postări ${stats.posts}, aplicări ${stats.applications}, poză de profil ${stats.hasAvatar ? "da" : "nu"}, profil publicat ${stats.published ? "da" : "nu"}.`,
    maxTokens: 800,
    fallback,
  });
  const d = result.data;
  result.data = { strengths: d.strengths.slice(0, 4), improvements: d.improvements.slice(0, 5), nextSteps: d.nextSteps.slice(0, 4) };
  return result;
}

// ───────────────────────── Gig creator ─────────────────────────

export const opportunityDraftSchema = z.object({
  title: z.string().max(140),
  description: z.string().max(2500),
  type: z.enum(OpportunityType),
  workMode: z.enum(WorkMode),
  city: z.string().nullable(),
  categorySlugs: z.array(z.string()).max(3),
  skills: z.array(z.string().max(60)).max(6),
  budgetType: z.enum(BudgetType),
  budgetMinRon: z.number().nullable(),
  budgetMaxRon: z.number().nullable(),
  recurrence: z.string().nullable(),
  durationText: z.string().nullable(),
  artistsNeeded: z.number().int().min(1).max(50),
  startDate: z.string().nullable().describe("YYYY-MM-DD doar dacă data apare explicit"),
  requirements: z.string().max(1500).nullable(),
  applicationInstructions: z.string().max(800).nullable(),
});
export const gigCreatorSchema = z.object({
  drafts: z.array(opportunityDraftSchema).min(1).max(4),
  missingInfo: z.array(z.string().max(200)).max(6),
});
export type OpportunityDraft = z.infer<typeof opportunityDraftSchema>;

export async function generateOpportunityDrafts(userId: string, description: string) {
  const index = await getTaxonomyIndex();
  const result = await runAI({
    feature: "gig_creator",
    userId,
    schema: gigCreatorSchema,
    system: `Transformi o descriere liberă într-una sau mai multe oportunități (gig-uri) structurate pentru artiști.
- Dacă descrierea cere mai multe tipuri distincte de talent (ex. trupă + fotograf), creează câte o ciornă separată pentru fiecare.
- Nu inventa bugete, date, locații sau angajamente. Dacă bugetul lipsește: budgetType = NEGOTIABLE și sume null. Dacă este explicit neplătit: UNPAID.
- RANGE când există minim și maxim; PER_PERFORMANCE pentru plată pe seară/reprezentație; FIXED pentru sumă unică.
- categorySlugs: doar slug-uri din listă.
- missingInfo: informații critice care lipsesc (dată, oraș, buget, durată etc.).
${taxonomyPrompt(index)}`,
    prompt: userData("descriere_oportunitate", description, 3000),
    maxTokens: 2000,
    fallback: () => fallbackOpportunity(description, (slug) => index.bySlug.get(slug)?.name ?? slug),
  });
  for (const d of result.data.drafts) d.categorySlugs = validSlugs(index, d.categorySlugs, ["CATEGORY", "SUBCATEGORY"]);
  return result;
}

function fallbackOpportunity(description: string, nameOf: (slug: string) => string) {
  const subs = detectSlugs(description).filter((s) => !s.startsWith("genre-"));
  const budget = detectBudgetRon(description);
  const city = detectCity(description);
  const recurrence = detectRecurrence(description);
  const remote = detectRemote(description);
  const unpaid = /neplatit|neremunerat|voluntar|fara plata/.test(description.normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase());
  const base = (cat: string | null): OpportunityDraft => ({
    // Template title from the detected role; the user edits it before publishing.
    title: cat
      ? `${nameOf(cat)}${recurrence ? ` - ${recurrence.toLowerCase()}` : ""}${city ? `, ${city}` : ""}`
      : description.split(/[.\n]/)[0]!.slice(0, 100).trim(),
    description: description.trim().slice(0, 2000),
    type: recurrence ? "RECURRING_GIG" : "ONE_TIME_GIG",
    workMode: remote ? "REMOTE" : "ON_SITE",
    city,
    categorySlugs: cat ? [cat] : [],
    skills: [],
    budgetType: unpaid ? "UNPAID" : budget ? (recurrence ? "PER_PERFORMANCE" : "FIXED") : "NEGOTIABLE",
    budgetMinRon: unpaid ? null : budget,
    budgetMaxRon: null,
    recurrence,
    durationText: null,
    artistsNeeded: 1,
    startDate: null,
    requirements: null,
    applicationInstructions: "Trimite un mesaj scurt de prezentare și 2-3 lucrări relevante din portofoliu.",
  });
  return {
    drafts: subs.length > 1 ? subs.slice(0, 3).map(base) : [base(subs[0] ?? null)],
    missingInfo: [!city && !remote && "Orașul / locația", !budget && !unpaid && "Bugetul", "Data de început"].filter((v): v is string => !!v),
  };
}

// ───────────────────────── Application drafting ─────────────────────────

export const applicationDraftSchema = z.object({ message: z.string().max(1500) });

export async function generateApplicationMessage(userId: string, facts: ProfileFacts, opportunity: { title: string; description: string }) {
  return runAI({
    feature: "application_draft",
    userId,
    schema: applicationDraftSchema,
    system:
      "Scrii un mesaj de aplicare scurt (4-6 propoziții), la persoana I, pentru o oportunitate. Folosește DOAR calificările din profil; nu inventa experiență. Încheie politicos, fără a promite disponibilitate.",
    prompt: `${factsBlock(facts)}\n${userData("oportunitate", `${opportunity.title}\n${opportunity.description}`, 2000)}`,
    maxTokens: 700,
    fallback: () => ({
      message: `Bună ziua! Sunt ${facts.displayName}${facts.categories[0] ? ` (${facts.categories[0].toLowerCase()})` : ""} și mă interesează oportunitatea „${opportunity.title}”. ${
        facts.experienceYears ? `Am ${facts.experienceYears} ani de experiență` : "Am atașat câteva lucrări relevante"
      } și cred că stilul meu s-ar potrivi cu ce căutați. Aș fi bucuros să discutăm detaliile și disponibilitatea. Mulțumesc!`,
    }),
  });
}
