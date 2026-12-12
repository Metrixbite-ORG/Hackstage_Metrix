/**
 * Deterministic compatibility scoring shared by AI Talent Finder, AI Gig Finder and the
 * Lineup Builder. Scores estimate fit with a specific request - never a person's value.
 * Unknown information is scored differently from confirmed incompatibility.
 */

export const MATCH_WEIGHTS = {
  category: 35,
  skills: 20,
  location: 15,
  budget: 15,
  keywords: 10,
  preference: 5,
} as const;

export type MatchResult = { score: number; reasons: string[]; cautions: string[] };

export type TalentFacts = {
  categorySlugs: string[]; // subcategories + top categories + genres the talent has
  topCategorySlugs: string[];
  skillNames: string[];
  city: string | null;
  remoteAvailable: boolean;
  travelAvailable: boolean;
  minPriceMinor: number | null;
  searchableText: string; // normalized headline/bio/tags/service titles
  preferredOpportunityTypes: string[];
};

export type TalentRequirements = {
  categorySlugs: string[]; // requested subcategories/top categories
  topCategorySlugs: string[]; // their top-level parents
  genreSlugs: string[];
  skillNames: string[];
  city: string | null;
  remote: boolean;
  maxBudgetMinor: number | null;
  keywords: string[];
  opportunityType?: string | null;
};

type Acc = { earned: number; possible: number; reasons: string[]; cautions: string[] };

function finish(acc: Acc): MatchResult {
  const score = acc.possible > 0 ? Math.round((acc.earned / acc.possible) * 100) : 50;
  return { score: Math.max(1, Math.min(99, score)), reasons: acc.reasons, cautions: acc.cautions };
}

const norm = (s: string) =>
  s
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "")
    .toLowerCase();

export function scoreTalent(t: TalentFacts, r: TalentRequirements, names: (slug: string) => string = (s) => s): MatchResult {
  const acc: Acc = { earned: 0, possible: 0, reasons: [], cautions: [] };
  const W = MATCH_WEIGHTS;

  // Category compatibility
  if (r.categorySlugs.length || r.topCategorySlugs.length) {
    acc.possible += W.category;
    const exact = r.categorySlugs.filter((s) => t.categorySlugs.includes(s));
    const sameTop = r.topCategorySlugs.filter((s) => t.topCategorySlugs.includes(s));
    if (exact.length) {
      acc.earned += W.category;
      acc.reasons.push(`Activează în ${exact.map(names).join(", ")}`);
    } else if (sameTop.length) {
      acc.earned += W.category * 0.55;
      acc.reasons.push(`Categorie apropiată: ${sameTop.map(names).join(", ")}`);
    }
  }

  // Skills & genres
  const wantedGenres = r.genreSlugs;
  const wantedSkills = r.skillNames.map(norm);
  if (wantedGenres.length || wantedSkills.length) {
    acc.possible += W.skills;
    const genreHits = wantedGenres.filter((g) => t.categorySlugs.includes(g));
    const talentSkills = t.skillNames.map(norm);
    const skillHits = wantedSkills.filter((w) => talentSkills.some((s) => s.includes(w) || w.includes(s)));
    const total = wantedGenres.length + wantedSkills.length;
    const hits = genreHits.length + skillHits.length;
    acc.earned += (W.skills * hits) / total;
    if (genreHits.length) acc.reasons.push(`Gen: ${genreHits.map(names).join(", ")}`);
    if (skillHits.length) acc.reasons.push(`Abilități potrivite: ${skillHits.length}/${wantedSkills.length}`);
  }

  // Location / remote
  if (r.remote) {
    acc.possible += W.location;
    if (t.remoteAvailable) {
      acc.earned += W.location;
      acc.reasons.push("Lucrează la distanță");
    }
  } else if (r.city) {
    acc.possible += W.location;
    if (t.city && norm(t.city) === norm(r.city)) {
      acc.earned += W.location;
      acc.reasons.push(`Din ${t.city}`);
    } else if (t.travelAvailable) {
      acc.earned += W.location * 0.6;
      acc.reasons.push("Disponibil pentru deplasări");
    } else if (!t.city) {
      acc.earned += W.location * 0.3;
      acc.cautions.push("Locația nu este specificată");
    } else {
      acc.cautions.push(`Se află în ${t.city}`);
    }
  }

  // Budget
  if (r.maxBudgetMinor != null) {
    acc.possible += W.budget;
    if (t.minPriceMinor == null) {
      acc.earned += W.budget * 0.5; // unknown ≠ incompatible
      acc.cautions.push("Prețul se stabilește la cerere");
    } else if (t.minPriceMinor <= r.maxBudgetMinor) {
      acc.earned += W.budget;
      acc.reasons.push("Preț de pornire în buget");
    } else {
      acc.cautions.push("Prețul de pornire depășește bugetul");
    }
  }

  // Free-text keywords against public profile/portfolio/service text
  if (r.keywords.length) {
    acc.possible += W.keywords;
    const hits = r.keywords.filter((k) => t.searchableText.includes(norm(k)));
    acc.earned += (W.keywords * hits.length) / r.keywords.length;
    if (hits.length >= 2) acc.reasons.push(`Profil relevant pentru „${hits.slice(0, 2).join("”, „")}”`);
  }

  // Collaboration preference
  if (r.opportunityType && t.preferredOpportunityTypes.length) {
    acc.possible += W.preference;
    if (t.preferredOpportunityTypes.includes(r.opportunityType)) {
      acc.earned += W.preference;
      acc.reasons.push("Preferă acest tip de colaborare");
    }
  }

  acc.cautions.push("Disponibilitatea necesită confirmare");
  return finish(acc);
}

export type OpportunityFacts = {
  categorySlugs: string[];
  topCategorySlugs: string[];
  skillNames: string[];
  city: string | null;
  workMode: "ON_SITE" | "REMOTE" | "HYBRID";
  budgetType: string;
  budgetMinMinor: number | null;
  budgetMaxMinor: number | null;
  type: string;
  searchableText: string;
};

/** Talent → opportunity direction (AI Gig Finder). Mirrors scoreTalent's weights. */
export function scoreOpportunity(t: TalentFacts, o: OpportunityFacts, names: (slug: string) => string = (s) => s): MatchResult {
  const acc: Acc = { earned: 0, possible: 0, reasons: [], cautions: [] };
  const W = MATCH_WEIGHTS;

  if (o.categorySlugs.length) {
    acc.possible += W.category;
    const exact = o.categorySlugs.filter((s) => t.categorySlugs.includes(s));
    const sameTop = o.topCategorySlugs.filter((s) => t.topCategorySlugs.includes(s));
    if (exact.length) {
      acc.earned += W.category;
      acc.reasons.push(`Se potrivește cu ${exact.map(names).join(", ")}`);
    } else if (sameTop.length) {
      acc.earned += W.category * 0.55;
      acc.reasons.push(`Din aceeași zonă: ${sameTop.map(names).join(", ")}`);
    }
  }

  if (o.skillNames.length) {
    acc.possible += W.skills;
    const mine = t.skillNames.map(norm);
    const hits = o.skillNames.filter((s) => mine.some((m) => m.includes(norm(s)) || norm(s).includes(m)));
    acc.earned += (W.skills * hits.length) / o.skillNames.length;
    if (hits.length) acc.reasons.push(`Ai ${hits.length} din ${o.skillNames.length} abilități cerute`);
  }

  acc.possible += W.location;
  if (o.workMode === "REMOTE") {
    if (t.remoteAvailable) {
      acc.earned += W.location;
      acc.reasons.push("Se poate lucra la distanță");
    } else {
      acc.earned += W.location * 0.5;
    }
  } else if (o.city && t.city && norm(o.city) === norm(t.city)) {
    acc.earned += W.location;
    acc.reasons.push(`În orașul tău (${o.city})`);
  } else if (t.travelAvailable || o.workMode === "HYBRID") {
    acc.earned += W.location * 0.6;
    if (o.city) acc.reasons.push(`În ${o.city} - ai indicat că accepți deplasări`);
  } else if (o.city) {
    acc.cautions.push(`Locație: ${o.city}`);
  }

  acc.possible += W.budget;
  const top = o.budgetMaxMinor ?? o.budgetMinMinor;
  if (o.budgetType === "UNPAID") {
    acc.cautions.push("Oportunitate neremunerată");
  } else if (top == null || o.budgetType === "UNDISCLOSED" || o.budgetType === "NEGOTIABLE") {
    acc.earned += W.budget * 0.5;
    acc.cautions.push("Bugetul se negociază");
  } else if (t.minPriceMinor == null || top >= t.minPriceMinor) {
    acc.earned += W.budget;
    acc.reasons.push("Bugetul acoperă prețurile tale");
  } else {
    acc.earned += W.budget * 0.2;
    acc.cautions.push("Bugetul este sub prețul tău de pornire");
  }

  if (t.preferredOpportunityTypes.length) {
    acc.possible += W.preference;
    if (t.preferredOpportunityTypes.includes(o.type)) {
      acc.earned += W.preference;
      acc.reasons.push("Tip de colaborare preferat");
    }
  }

  return finish(acc);
}
