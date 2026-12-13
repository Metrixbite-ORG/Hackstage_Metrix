"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { db } from "@/lib/db";
import { requireUser } from "@/lib/auth/session";
import { runAction, ok, type ActionResult } from "@/lib/actions";
import { t } from "@/lib/i18n";
import { requireTalentProfile } from "@/server/permissions";
import { PROFILE_THEME_KEYS } from "@/config/profile-themes";

const schema = z.object({
  enabled: z.boolean(),
  title: z.string().trim().max(80, t.validation.maxLength),
  accentTheme: z.enum(PROFILE_THEME_KEYS as [string, ...string[]]),
  slides: z.array(z.object({ itemId: z.string().min(1), caption: z.string().trim().max(160, t.validation.maxLength) })).max(12),
  highlights: z.array(z.string().trim().max(40, t.validation.maxLength)).max(4).default([]),
});

/** Saves the showcase (slides must be the artist's own published portfolio items) and the profile accent. */
export async function saveShowcase(input: z.input<typeof schema>): Promise<ActionResult> {
  return runAction(async () => {
    const user = await requireUser();
    const profile = await requireTalentProfile(user.id);
    const d = schema.parse(input);
    const owned = await db.portfolioItem.findMany({
      where: { id: { in: d.slides.map((s) => s.itemId) }, talentProfileId: profile.id, isPublished: true },
      select: { id: true },
    });
    const ownedIds = new Set(owned.map((o) => o.id));
    const slides = d.slides.filter((s) => ownedIds.has(s.itemId));
    if (d.enabled && !slides.length) return { ok: false, error: t.showcase.needSlides };
    await db.talentProfile.update({
      where: { id: profile.id },
      data: { showcaseEnabled: d.enabled, showcaseTitle: d.title || null, showcaseSlides: slides, accentTheme: d.accentTheme, highlights: d.highlights.filter(Boolean) },
    });
    revalidatePath("/app/talent/showcase");
    revalidatePath(`/talent/${profile.slug}`);
    return ok(undefined, t.showcase.saved);
  });
}
