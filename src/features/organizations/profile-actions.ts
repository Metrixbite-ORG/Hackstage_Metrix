"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { OrganizationType } from "@/generated/prisma/enums";
import { db } from "@/lib/db";
import { requireUser } from "@/lib/auth/session";
import { runAction, ok, type ActionResult } from "@/lib/actions";
import { t } from "@/lib/i18n";
import { assertOrgPermission, NotFoundError } from "@/server/permissions";
import { mediaUrl } from "@/server/storage/urls";

const schema = z.object({
  organizationId: z.string().min(1),
  name: z.string().trim().min(2, t.validation.minLength).max(80, t.validation.maxLength),
  type: z.enum(OrganizationType),
  description: z.string().trim().max(2000, t.validation.maxLength),
  city: z.string().trim().max(80),
  website: z.preprocess(
    (v) => (typeof v === "string" && v.trim() && !/^https?:\/\//i.test(v.trim()) ? `https://${v.trim()}` : typeof v === "string" ? v.trim() : v),
    z.union([z.literal(""), z.url(t.validation.invalidUrl)]),
  ),
  logoMediaId: z.string().nullable(),
  coverMediaId: z.string().nullable(),
});

/** Updates the organization's public profile. Only owners/admins (manageOrganization). Images must be the editor's own public uploads. */
export async function updateOrganizationProfile(input: z.input<typeof schema>): Promise<ActionResult> {
  return runAction(async () => {
    const user = await requireUser();
    const d = schema.parse(input);
    await assertOrgPermission(user.id, d.organizationId, "manageOrganization");
    const pick = async (id: string | null) => {
      if (!id) return undefined;
      const asset = await db.mediaAsset.findFirst({ where: { id, ownerId: user.id, type: "IMAGE", visibility: "PUBLIC" } });
      if (!asset) throw new NotFoundError();
      return mediaUrl(asset);
    };
    const [logoUrl, coverUrl] = await Promise.all([pick(d.logoMediaId), pick(d.coverMediaId)]);
    const org = await db.organization.update({
      where: { id: d.organizationId },
      data: {
        name: d.name,
        type: d.type,
        description: d.description || null,
        city: d.city || null,
        website: d.website || null,
        ...(logoUrl && { logoUrl }),
        ...(coverUrl && { coverUrl }),
      },
    });
    revalidatePath(`/app/organizations/${org.id}`, "layout");
    revalidatePath(`/organizations/${org.slug}`);
    return ok(undefined, t.orgProfile.saved);
  });
}
