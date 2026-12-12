import "server-only";
import { db } from "@/lib/db";
import { mediaUrl } from "@/server/storage/urls";

/** Shared data for service create/edit pages. */
export async function serviceFormData(userId: string) {
  const [cats, images] = await Promise.all([
    db.category.findMany({ where: { kind: { in: ["CATEGORY", "SUBCATEGORY"] } }, include: { parent: true }, orderBy: [{ sortOrder: "asc" }, { name: "asc" }] }),
    db.mediaAsset.findMany({ where: { ownerId: userId, type: "IMAGE" }, orderBy: { createdAt: "desc" }, take: 40 }),
  ]);
  return {
    categories: cats.map((c) => ({ id: c.id, slug: c.slug, name: c.name, parentName: c.parent?.name ?? null })),
    images: images.map((m) => ({ id: m.id, url: mediaUrl(m), title: m.title })),
  };
}
