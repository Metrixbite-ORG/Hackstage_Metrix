import { describe, expect, it } from "vitest";
import { fallbackTalentQuery, talentQuerySchema } from "@/server/matching/talent-finder";
import { gigCreatorSchema, generateOpportunityDrafts } from "@/server/ai/features";
import { getAIProvider } from "@/server/ai/provider";

describe("AI output validation", () => {
  it("rejects malformed structured output", () => {
    expect(talentQuerySchema.safeParse({ categorySlugs: "bands" }).success).toBe(false);
    expect(gigCreatorSchema.safeParse({ drafts: [] }).success).toBe(false);
  });

  it("deterministic talent-query fallback always satisfies the AI schema", () => {
    const q = fallbackTalentQuery("Caut o trupă de jazz în București, buget 2.000 lei, în fiecare vineri");
    expect(talentQuerySchema.safeParse(q).success).toBe(true);
    expect(q.maxBudgetRon).toBe(2000);
    expect(q.city).toBe("București");
    expect(q.recurrence).toBe("Săptămânal, vinerea");
  });
});

describe("AI fallback (no provider configured)", () => {
  it("runs in deterministic mode when AI_PROVIDER=none", () => {
    if (process.env.AI_PROVIDER && process.env.AI_PROVIDER !== "none") return;
    expect(getAIProvider()).toBeNull();
  });

  it("splits multi-role briefs into separate drafts, never inventing a budget", async () => {
    if (process.env.AI_PROVIDER && process.env.AI_PROVIDER !== "none") return;
    const { db } = await import("@/lib/db");
    const user = await db.user.findFirst({ select: { id: true } });
    if (!user) return; // requires a seeded database
    const res = await generateOpportunityDrafts(user.id, "Căutăm o trupă rock și un fotograf de concert pentru festivalul din Brașov.");
    expect(res.source).toBe("fallback");
    expect(gigCreatorSchema.safeParse(res.data).success).toBe(true);
    expect(res.data.drafts.length).toBeGreaterThanOrEqual(2);
    for (const d of res.data.drafts) {
      expect(d.budgetType).toBe("NEGOTIABLE");
      expect(d.budgetMinRon).toBeNull();
    }
    await db.$disconnect();
  });
});
