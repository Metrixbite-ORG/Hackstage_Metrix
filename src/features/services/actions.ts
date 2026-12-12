"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { db } from "@/lib/db";
import { requireUser } from "@/lib/auth/session";
import { runAction, ok, type ActionResult } from "@/lib/actions";
import { t } from "@/lib/i18n";
import { toMinor } from "@/lib/format";
import { NotFoundError, requireTalentProfile } from "@/server/permissions";
import { mediaUrl } from "@/server/storage/urls";
import { PricingType, PublishStatus } from "@/generated/prisma/enums";

const serviceSchema = z
  .object({
    title: z.string().trim().min(4, t.validation.minLength).max(120, t.validation.maxLength),
    description: z.string().trim().min(20, t.validation.minLength).max(4000, t.validation.maxLength),
    categoryId: z.string().optional(),
    pricingType: z.enum(PricingType),
    basePriceRon: z.coerce.number().positive(t.validation.positiveNumber).max(1_000_000).optional().nullable(),
    durationText: z.string().trim().max(120).optional(),
    deliverables: z.string().max(2000).optional(),
    locationNote: z.string().trim().max(200).optional(),
    remoteAvailable: z.boolean(),
    cancellationTerms: z.string().trim().max(1000).optional(),
    coverMediaId: z.string().optional().nullable(),
    status: z.enum(PublishStatus),
  })
  .refine((v) => v.pricingType === "CUSTOM_QUOTE" || (v.basePriceRon != null && v.basePriceRon > 0), {
    message: t.validation.positiveNumber,
    path: ["basePriceRon"],
  });

export type ServiceInput = z.input<typeof serviceSchema>;

export async function saveService(id: string | null, input: ServiceInput): Promise<ActionResult<{ id: string }>> {
  return runAction(async () => {
    const user = await requireUser();
    const profile = await requireTalentProfile(user.id);
    const data = serviceSchema.parse(input);
    if (id) {
      const existing = await db.service.findFirst({ where: { id, talentProfileId: profile.id } });
      if (!existing) throw new NotFoundError();
    }
    let coverUrl: string | undefined;
    if (data.coverMediaId) {
      const asset = await db.mediaAsset.findFirst({ where: { id: data.coverMediaId, ownerId: user.id, type: "IMAGE" } });
      if (asset) coverUrl = mediaUrl(asset);
    }
    const category = data.categoryId ? await db.category.findUnique({ where: { id: data.categoryId } }) : null;
    const fields = {
      title: data.title,
      description: data.description,
      categoryId: category?.id ?? null,
      pricingType: data.pricingType,
      basePriceMinor: data.pricingType === "CUSTOM_QUOTE" || data.basePriceRon == null ? null : toMinor(data.basePriceRon),
      currency: "RON",
      durationText: data.durationText || null,
      deliverables: (data.deliverables ?? "")
        .split(/\r?\n/)
        .map((d) => d.trim())
        .filter(Boolean)
        .slice(0, 20),
      locationNote: data.locationNote || null,
      remoteAvailable: data.remoteAvailable,
      cancellationTerms: data.cancellationTerms || null,
      status: data.status,
      ...(coverUrl ? { coverUrl } : {}),
    };
    const service = id
      ? await db.service.update({ where: { id }, data: fields })
      : await db.service.create({ data: { ...fields, talentProfileId: profile.id } });
    revalidatePath("/app/talent/services");
    revalidatePath(`/services/${service.id}`);
    return ok({ id: service.id }, t.services.created);
  });
}

export async function deleteService(id: string): Promise<ActionResult> {
  return runAction(async () => {
    const user = await requireUser();
    const profile = await requireTalentProfile(user.id);
    const res = await db.service.deleteMany({ where: { id: z.string().min(1).parse(id), talentProfileId: profile.id } });
    if (!res.count) throw new NotFoundError();
    revalidatePath("/app/talent/services");
    return ok(undefined);
  });
}
