import "server-only";
import { z } from "zod";
import { db } from "@/lib/db";
import { mediaUrl } from "@/server/storage/urls";

const slidesSchema = z.array(z.object({ itemId: z.string(), caption: z.string().default("") }));

/** Reads the stored JSON defensively (invalid data → no slides). */
export function parseShowcaseSlides(value: unknown): { itemId: string; caption: string }[] {
  const parsed = slidesSchema.safeParse(value);
  return parsed.success ? parsed.data : [];
}

/** Public slides for a profile: only items that are still published and public, in the saved order. */
export async function loadPublicShowcase(profile: { id: string; displayName: string; showcaseEnabled: boolean; showcaseSlides: unknown }) {
  if (!profile.showcaseEnabled) return [];
  const slides = parseShowcaseSlides(profile.showcaseSlides);
  if (!slides.length) return [];
  const items = await db.portfolioItem.findMany({
    where: { id: { in: slides.map((s) => s.itemId) }, talentProfileId: profile.id, isPublished: true, mediaAsset: { visibility: "PUBLIC", type: { in: ["IMAGE", "VIDEO"] } } },
    include: { mediaAsset: true },
  });
  const byId = new Map(items.map((i) => [i.id, i]));
  return slides
    .map((s) => {
      const it = byId.get(s.itemId);
      if (!it) return null;
      return { key: it.id, url: mediaUrl(it.mediaAsset), type: it.mediaAsset.type === "VIDEO" ? ("VIDEO" as const) : ("IMAGE" as const), caption: s.caption || it.title || profile.displayName };
    })
    .filter((v): v is NonNullable<typeof v> => !!v);
}
