"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { db } from "@/lib/db";
import { requireUser } from "@/lib/auth/session";
import { runAction, ok, UserFacingError, type ActionResult } from "@/lib/actions";
import { t } from "@/lib/i18n";
import { requireTalentProfile } from "@/server/permissions";
import { OpportunityType } from "@/generated/prisma/enums";
import { mediaUrl } from "@/server/storage/urls";

const optionalText = (max: number) => z.string().trim().max(max, t.validation.maxLength).optional().transform((v) => v || null);
const optionalUrl = z
  .string()
  .trim()
  .max(300)
  .optional()
  .refine((v) => !v || /^https?:\/\//.test(v), t.validation.invalidUrl)
  .transform((v) => v || null);

const profileSchema = z.object({
  displayName: z.string().trim().min(2, t.validation.minLength).max(80, t.validation.maxLength),
  slug: z
    .string()
    .trim()
    .min(3, t.validation.minLength)
    .max(60, t.validation.maxLength)
    .regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/, t.validation.slugFormat),
  headline: optionalText(120),
  bio: optionalText(3000),
  city: optionalText(80),
  experienceYears: z.coerce.number().int().min(0).max(80).nullable().optional(),
  achievements: optionalText(2000),
  collaborations: optionalText(2000),
  languages: z.array(z.string().trim().min(1).max(40)).max(10),
  website: optionalUrl,
  instagram: optionalText(120),
  youtube: optionalText(200),
  remoteAvailable: z.boolean(),
  travelAvailable: z.boolean(),
  availabilityNote: optionalText(300),
  preferredOpportunityTypes: z.array(z.enum(OpportunityType)).max(8),
  showCity: z.boolean(),
  showSocialLinks: z.boolean(),
  showExperience: z.boolean(),
  categoryIds: z.array(z.string()).max(12),
  skillIds: z.array(z.string()).max(20),
  avatarMediaId: z.string().nullable().optional(),
  coverMediaId: z.string().nullable().optional(),
});

export type ProfileInput = z.input<typeof profileSchema>;

export async function updateTalentProfile(input: ProfileInput): Promise<ActionResult> {
  return runAction(async () => {
    const user = await requireUser();
    const profile = await requireTalentProfile(user.id);
    const data = profileSchema.parse(input);

    if (data.slug !== profile.slug) {
      const taken = await db.talentProfile.findUnique({ where: { slug: data.slug }, select: { id: true } });
      if (taken) return { ok: false, error: t.validation.slugTaken, fieldErrors: { slug: t.validation.slugTaken } };
    }

    // Only the user's own image assets may become avatar/cover.
    async function ownImageUrl(id: string | null | undefined) {
      if (!id) return undefined;
      const asset = await db.mediaAsset.findFirst({ where: { id, ownerId: user.id, type: "IMAGE" } });
      if (!asset) throw new UserFacingError(t.common.forbidden);
      return mediaUrl(asset);
    }
    const [avatarUrl, coverUrl] = await Promise.all([ownImageUrl(data.avatarMediaId), ownImageUrl(data.coverMediaId)]);

    const categories = await db.category.findMany({ where: { id: { in: data.categoryIds } }, select: { id: true, kind: true } });
    const skills = await db.skill.findMany({ where: { id: { in: data.skillIds } }, select: { id: true } });
    const firstTop = categories.find((c) => c.kind === "CATEGORY")?.id;

    await db.$transaction([
      db.talentProfile.update({
        where: { id: profile.id },
        data: {
          displayName: data.displayName,
          slug: data.slug,
          headline: data.headline,
          bio: data.bio,
          city: data.city,
          experienceYears: data.experienceYears ?? null,
          achievements: data.achievements,
          collaborations: data.collaborations,
          languages: data.languages,
          website: data.website,
          instagram: data.instagram,
          youtube: data.youtube,
          remoteAvailable: data.remoteAvailable,
          travelAvailable: data.travelAvailable,
          availabilityNote: data.availabilityNote,
          preferredOpportunityTypes: data.preferredOpportunityTypes,
          showCity: data.showCity,
          showSocialLinks: data.showSocialLinks,
          showExperience: data.showExperience,
          lastActiveAt: new Date(),
          ...(avatarUrl !== undefined ? { avatarUrl } : {}),
          ...(coverUrl !== undefined ? { coverUrl } : {}),
        },
      }),
      db.talentCategory.deleteMany({ where: { talentProfileId: profile.id } }),
      db.talentCategory.createMany({
        data: categories.map((c) => ({ talentProfileId: profile.id, categoryId: c.id, isPrimary: c.id === firstTop })),
      }),
      db.talentSkill.deleteMany({ where: { talentProfileId: profile.id } }),
      db.talentSkill.createMany({ data: skills.map((s) => ({ talentProfileId: profile.id, skillId: s.id })) }),
    ]);
    revalidatePath("/app/talent", "layout");
    revalidatePath(`/talent/${data.slug}`);
    return ok(undefined, t.common.saved);
  });
}

export async function setProfilePublished(published: boolean): Promise<ActionResult> {
  return runAction(async () => {
    const user = await requireUser();
    const profile = await requireTalentProfile(user.id);
    await db.talentProfile.update({ where: { id: profile.id }, data: { isPublished: z.boolean().parse(published), lastActiveAt: new Date() } });
    revalidatePath("/app/talent", "layout");
    return ok(undefined, published ? t.profileEditor.published : t.profileEditor.unpublished);
  });
}

/** Applies AI-suggested (user-reviewed) text fields. Never auto-publishes. */
export async function applyProfileSuggestions(input: {
  headline?: string;
  bio?: string;
  categorySlugs?: string[];
  skillNames?: string[];
}): Promise<ActionResult> {
  return runAction(async () => {
    const user = await requireUser();
    const profile = await requireTalentProfile(user.id);
    const data = z
      .object({
        headline: z.string().trim().max(120).optional(),
        bio: z.string().trim().max(3000).optional(),
        categorySlugs: z.array(z.string()).max(10).optional(),
        skillNames: z.array(z.string()).max(15).optional(),
      })
      .parse(input);
    const ops = [];
    ops.push(
      db.talentProfile.update({
        where: { id: profile.id },
        data: { ...(data.headline ? { headline: data.headline } : {}), ...(data.bio ? { bio: data.bio } : {}) },
      }),
    );
    if (data.categorySlugs?.length) {
      const cats = await db.category.findMany({ where: { slug: { in: data.categorySlugs } }, include: { parent: true } });
      const ids = new Set<string>();
      for (const c of cats) {
        ids.add(c.id);
        if (c.parent) ids.add(c.parent.id);
      }
      const existing = await db.talentCategory.findMany({ where: { talentProfileId: profile.id } });
      const hasPrimary = existing.some((e) => e.isPrimary);
      const firstTop = cats.find((c) => c.kind === "CATEGORY")?.id ?? cats.find((c) => c.parent)?.parent?.id;
      ops.push(
        db.talentCategory.createMany({
          data: [...ids].map((id) => ({ talentProfileId: profile.id, categoryId: id, isPrimary: !hasPrimary && id === firstTop })),
          skipDuplicates: true,
        }),
      );
    }
    if (data.skillNames?.length) {
      const skills = await db.skill.findMany({ where: { name: { in: data.skillNames, mode: "insensitive" } } });
      ops.push(db.talentSkill.createMany({ data: skills.map((s) => ({ talentProfileId: profile.id, skillId: s.id })), skipDuplicates: true }));
    }
    await db.$transaction(ops);
    revalidatePath("/app/talent", "layout");
    return ok(undefined, t.studio.applied);
  });
}
