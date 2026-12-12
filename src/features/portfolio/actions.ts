"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { db } from "@/lib/db";
import { requireUser } from "@/lib/auth/session";
import { runAction, ok, type ActionResult } from "@/lib/actions";
import { t } from "@/lib/i18n";
import { splitList } from "@/lib/format";
import { NotFoundError, requireTalentProfile } from "@/server/permissions";
import { deleteStoredMedia } from "@/server/storage/media";

/** Loads a portfolio item only if it belongs to the caller's talent profile. */
async function ownItem(itemId: string) {
  const user = await requireUser();
  const profile = await requireTalentProfile(user.id);
  const item = await db.portfolioItem.findFirst({ where: { id: z.string().min(1).parse(itemId), talentProfileId: profile.id }, include: { mediaAsset: true } });
  if (!item) throw new NotFoundError();
  return { user, profile, item };
}

function done(message?: string): ActionResult {
  revalidatePath("/app/talent/portfolio");
  return ok(undefined, message);
}

export async function toggleFeatured(itemId: string): Promise<ActionResult> {
  return runAction(async () => {
    const { item } = await ownItem(itemId);
    await db.portfolioItem.update({ where: { id: item.id }, data: { isFeatured: !item.isFeatured } });
    return done();
  });
}

export async function moveItem(itemId: string, direction: "up" | "down"): Promise<ActionResult> {
  return runAction(async () => {
    const { item, profile } = await ownItem(itemId);
    const items = await db.portfolioItem.findMany({ where: { talentProfileId: profile.id }, orderBy: [{ sortOrder: "asc" }, { createdAt: "asc" }], select: { id: true } });
    const idx = items.findIndex((i) => i.id === item.id);
    const swap = direction === "up" ? idx - 1 : idx + 1;
    if (swap < 0 || swap >= items.length) return done();
    [items[idx], items[swap]] = [items[swap]!, items[idx]!];
    // Re-number the whole list so ordering stays dense and deterministic.
    await db.$transaction(items.map((i, n) => db.portfolioItem.update({ where: { id: i.id }, data: { sortOrder: n } })));
    return done();
  });
}

export async function toggleVisibility(itemId: string): Promise<ActionResult> {
  return runAction(async () => {
    const { item } = await ownItem(itemId);
    const next = item.mediaAsset.visibility === "PUBLIC" ? "PRIVATE" : "PUBLIC";
    await db.$transaction([
      db.mediaAsset.update({ where: { id: item.mediaAssetId }, data: { visibility: next } }),
      db.portfolioItem.update({ where: { id: item.id }, data: { isPublished: next === "PUBLIC" } }),
    ]);
    return done();
  });
}

const detailsSchema = z.object({
  title: z.string().trim().max(120, t.validation.maxLength),
  description: z.string().trim().max(1500, t.validation.maxLength),
  tags: z.string().max(400),
  collectionId: z.string().optional(),
});

export async function updateItemDetails(itemId: string, input: z.input<typeof detailsSchema>): Promise<ActionResult> {
  return runAction(async () => {
    const { item, profile } = await ownItem(itemId);
    const data = detailsSchema.parse(input);
    let collectionId: string | null = null;
    if (data.collectionId) {
      const c = await db.portfolioCollection.findFirst({ where: { id: data.collectionId, talentProfileId: profile.id } });
      collectionId = c?.id ?? null;
    }
    await db.$transaction([
      db.portfolioItem.update({ where: { id: item.id }, data: { title: data.title || null, description: data.description || null, collectionId } }),
      db.mediaAsset.update({
        where: { id: item.mediaAssetId },
        data: { title: data.title || null, description: data.description || null, tags: splitList(data.tags, 15).map((s) => s.toLowerCase()) },
      }),
    ]);
    return done(t.common.saved);
  });
}

export async function deleteItem(itemId: string): Promise<ActionResult> {
  return runAction(async () => {
    const { item, user } = await ownItem(itemId);
    // Remove the asset only if nothing else (posts, applications) still references it.
    const [posts, apps, others] = await Promise.all([
      db.postMedia.count({ where: { mediaAssetId: item.mediaAssetId } }),
      db.applicationPortfolioItem.count({ where: { mediaAssetId: item.mediaAssetId } }),
      db.portfolioItem.count({ where: { mediaAssetId: item.mediaAssetId, id: { not: item.id } } }),
    ]);
    await db.portfolioItem.delete({ where: { id: item.id } });
    if (!posts && !apps && !others && item.mediaAsset.ownerId === user.id) {
      await db.mediaAsset.delete({ where: { id: item.mediaAssetId } });
      await deleteStoredMedia(item.mediaAsset);
    }
    return done(t.portfolio.deleted);
  });
}

export async function createCollection(title: string): Promise<ActionResult> {
  return runAction(async () => {
    const user = await requireUser();
    const profile = await requireTalentProfile(user.id);
    const name = z.string().trim().min(2, t.validation.minLength).max(80).parse(title);
    const count = await db.portfolioCollection.count({ where: { talentProfileId: profile.id } });
    await db.portfolioCollection.create({ data: { talentProfileId: profile.id, title: name, sortOrder: count } });
    return done(t.common.saved);
  });
}
