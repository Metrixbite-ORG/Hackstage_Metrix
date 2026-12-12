import "server-only";
import { db } from "@/lib/db";

export type CompletenessTip = "avatar" | "cover" | "headline" | "bio" | "categories" | "skills" | "portfolio" | "services";

/** Guidance only - helps discoverability, never a measure of talent. */
export async function profileCompleteness(talentProfileId: string) {
  const p = await db.talentProfile.findUniqueOrThrow({
    where: { id: talentProfileId },
    include: {
      _count: {
        select: {
          categories: true,
          skills: true,
          portfolioItems: { where: { isPublished: true } },
          services: { where: { status: "PUBLISHED" } },
        },
      },
    },
  });
  const checks: [CompletenessTip, boolean][] = [
    ["avatar", !!p.avatarUrl],
    ["cover", !!p.coverUrl],
    ["headline", !!p.headline && p.headline.length >= 10],
    ["bio", !!p.bio && p.bio.length >= 80],
    ["categories", p._count.categories > 0],
    ["skills", p._count.skills > 0],
    ["portfolio", p._count.portfolioItems >= 3],
    ["services", p._count.services > 0],
  ];
  const done = checks.filter(([, ok]) => ok).length;
  return { percent: Math.round((done / checks.length) * 100), missing: checks.filter(([, ok]) => !ok).map(([k]) => k) };
}
