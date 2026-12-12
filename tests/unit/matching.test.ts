import { describe, expect, it } from "vitest";
import { scoreOpportunity, scoreTalent, type OpportunityFacts, type TalentFacts, type TalentRequirements } from "@/server/matching/scoring";
import { detectBudgetRon, detectCity, detectRecurrence, detectSlugs } from "@/server/matching/text";

const talent = (over: Partial<TalentFacts> = {}): TalentFacts => ({
  categorySlugs: ["photography", "wedding-photography"],
  topCategorySlugs: ["photography"],
  skillNames: ["Fotografie de nuntă", "Editare foto Lightroom"],
  city: "Cluj-Napoca",
  remoteAvailable: false,
  travelAvailable: false,
  minPriceMinor: 350000,
  searchableText: "fotograf nunta cluj",
  preferredOpportunityTypes: [],
  ...over,
});

const req = (over: Partial<TalentRequirements> = {}): TalentRequirements => ({
  categorySlugs: ["wedding-photography"],
  topCategorySlugs: ["photography"],
  genreSlugs: [],
  skillNames: [],
  city: "Cluj-Napoca",
  remote: false,
  maxBudgetMinor: 500000,
  keywords: [],
  ...over,
});

describe("scoreTalent", () => {
  it("ranks an exact category, local, in-budget talent highly", () => {
    const r = scoreTalent(talent(), req());
    expect(r.score).toBeGreaterThanOrEqual(90);
    expect(r.reasons.length).toBeGreaterThan(0);
  });

  it("scores a related-category talent lower than an exact match", () => {
    const exact = scoreTalent(talent(), req());
    const related = scoreTalent(talent({ categorySlugs: ["photography", "portrait-photography"] }), req());
    expect(related.score).toBeLessThan(exact.score);
  });

  it("treats unknown prices differently from confirmed over-budget prices", () => {
    const unknown = scoreTalent(talent({ minPriceMinor: null }), req());
    const over = scoreTalent(talent({ minPriceMinor: 900000 }), req());
    expect(unknown.score).toBeGreaterThan(over.score);
    expect(unknown.cautions.join(" ")).toContain("cerere");
    expect(over.cautions.join(" ")).toContain("depășește");
  });

  it("never claims availability is confirmed", () => {
    expect(scoreTalent(talent(), req()).cautions).toContain("Disponibilitatea necesită confirmare");
  });

  it("keeps scores within 1..99 (estimates, not certainties)", () => {
    const r = scoreTalent(talent(), req());
    expect(r.score).toBeLessThanOrEqual(99);
    expect(scoreTalent(talent({ categorySlugs: [], topCategorySlugs: [] }), req()).score).toBeGreaterThanOrEqual(1);
  });

  it("rewards remote availability for remote requests", () => {
    const remote = scoreTalent(talent({ remoteAvailable: true }), req({ remote: true, city: null }));
    const local = scoreTalent(talent({ remoteAvailable: false }), req({ remote: true, city: null }));
    expect(remote.score).toBeGreaterThan(local.score);
  });
});

describe("scoreOpportunity", () => {
  const opp = (over: Partial<OpportunityFacts> = {}): OpportunityFacts => ({
    categorySlugs: ["wedding-photography"],
    topCategorySlugs: ["photography"],
    skillNames: ["Fotografie de nuntă"],
    city: "Cluj-Napoca",
    workMode: "ON_SITE",
    budgetType: "FIXED",
    budgetMinMinor: 500000,
    budgetMaxMinor: null,
    type: "ONE_TIME_GIG",
    searchableText: "",
    ...over,
  });

  it("flags unpaid opportunities explicitly", () => {
    const r = scoreOpportunity(talent(), opp({ budgetType: "UNPAID", budgetMinMinor: null }));
    expect(r.cautions).toContain("Oportunitate neremunerată");
  });

  it("prefers paid, matching, local opportunities", () => {
    const good = scoreOpportunity(talent(), opp());
    const far = scoreOpportunity(talent(), opp({ city: "Iași", categorySlugs: ["djs"], topCategorySlugs: ["music-performance"] }));
    expect(good.score).toBeGreaterThan(far.score);
  });
});

describe("keyword extraction fallbacks", () => {
  it("parses Romanian budget formats", () => {
    expect(detectBudgetRon("buget până la 2.000 lei")).toBe(2000);
    expect(detectBudgetRon("aprox 1500 RON")).toBe(1500);
    expect(detectBudgetRon("fără buget")).toBeNull();
  });
  it("detects cities with or without diacritics", () => {
    expect(detectCity("eveniment in Bucuresti")).toBe("București");
    expect(detectCity("nuntă la Cluj")).toBe("Cluj-Napoca");
  });
  it("maps keywords to taxonomy slugs", () => {
    const slugs = detectSlugs("Caut o trupă de jazz și un fotograf de nuntă");
    expect(slugs).toEqual(expect.arrayContaining(["bands", "genre-jazz", "wedding-photography"]));
    expect(slugs).not.toContain("event-photography");
  });
  it("detects weekly recurrence", () => {
    expect(detectRecurrence("în fiecare vineri seara")).toBe("Săptămânal, vinerea");
  });
});
