"use server";

import { z } from "zod";
import { getCurrentUser } from "@/lib/auth/session";
import { aiTalentSearch } from "@/server/matching/talent-finder";
import { getFavoriteSets, getTalentCardsByIds, type TalentCardData } from "@/server/services/talent-queries";

export type AISearchResponse =
  | { ok: false; requiresAuth?: boolean; error?: string }
  | {
      ok: true;
      source: "ai" | "fallback";
      criteria: Awaited<ReturnType<typeof aiTalentSearch>>["criteria"];
      results: { talent: TalentCardData; score: number; reasons: string[]; favorited: boolean }[];
    };

export async function searchTalentWithAI(query: string): Promise<AISearchResponse> {
  const user = await getCurrentUser();
  if (!user) return { ok: false, requiresAuth: true };
  const text = z.string().trim().min(5).max(1500).safeParse(query);
  if (!text.success) return { ok: false, error: "too_short" };
  const res = await aiTalentSearch(text.data, user.id);
  const [cards, favs] = await Promise.all([
    getTalentCardsByIds(res.matches.map((m) => m.talentProfileId)),
    getFavoriteSets(user.id),
  ]);
  const byId = new Map(cards.map((c) => [c.id, c]));
  return {
    ok: true,
    source: res.source,
    criteria: res.criteria,
    results: res.matches
      .filter((m) => byId.has(m.talentProfileId))
      .map((m) => ({
        talent: byId.get(m.talentProfileId)!,
        score: m.score,
        reasons: m.reasons.length ? m.reasons : m.cautions.slice(0, 1),
        favorited: favs.talents.has(m.talentProfileId),
      })),
  };
}
