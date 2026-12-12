"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { db } from "@/lib/db";
import { getCurrentUser } from "@/lib/auth/session";

type ToggleResult = { ok: true; active: boolean } | { ok: false; requiresAuth: true };

const id = z.string().min(1).max(64);

export async function toggleFavoriteTalent(talentProfileId: string): Promise<ToggleResult> {
  const user = await getCurrentUser();
  if (!user) return { ok: false, requiresAuth: true };
  id.parse(talentProfileId);
  const existing = await db.favorite.findUnique({ where: { userId_talentProfileId: { userId: user.id, talentProfileId } } });
  if (existing) {
    await db.favorite.delete({ where: { id: existing.id } });
  } else {
    await db.favorite.create({ data: { userId: user.id, talentProfileId } });
  }
  revalidatePath("/app/favorites");
  return { ok: true, active: !existing };
}

export async function toggleFavoriteService(serviceId: string): Promise<ToggleResult> {
  const user = await getCurrentUser();
  if (!user) return { ok: false, requiresAuth: true };
  id.parse(serviceId);
  const existing = await db.favorite.findUnique({ where: { userId_serviceId: { userId: user.id, serviceId } } });
  if (existing) {
    await db.favorite.delete({ where: { id: existing.id } });
  } else {
    await db.favorite.create({ data: { userId: user.id, serviceId } });
  }
  revalidatePath("/app/favorites");
  return { ok: true, active: !existing };
}

export async function toggleFollow(talentProfileId: string): Promise<ToggleResult> {
  const user = await getCurrentUser();
  if (!user) return { ok: false, requiresAuth: true };
  id.parse(talentProfileId);
  const key = { followerId_talentProfileId: { followerId: user.id, talentProfileId } };
  const existing = await db.follow.findUnique({ where: key });
  if (existing) {
    await db.follow.delete({ where: key });
  } else {
    const profile = await db.talentProfile.findUnique({ where: { id: talentProfileId }, select: { userId: true } });
    if (!profile || profile.userId === user.id) return { ok: true, active: false };
    await db.follow.create({ data: { followerId: user.id, talentProfileId } });
  }
  return { ok: true, active: !existing };
}

export async function toggleLike(postId: string): Promise<ToggleResult> {
  const user = await getCurrentUser();
  if (!user) return { ok: false, requiresAuth: true };
  id.parse(postId);
  const key = { userId_postId: { userId: user.id, postId } };
  const existing = await db.like.findUnique({ where: key });
  if (existing) await db.like.delete({ where: key });
  else await db.like.create({ data: { userId: user.id, postId } });
  return { ok: true, active: !existing };
}

type CommentResult = { ok: true } | { ok: false; requiresAuth?: true; error?: string };

export async function addComment(postId: string, body: string): Promise<CommentResult> {
  const user = await getCurrentUser();
  if (!user) return { ok: false, requiresAuth: true };
  const parsed = z.object({ postId: id, body: z.string().trim().min(1).max(1000) }).safeParse({ postId, body });
  if (!parsed.success) return { ok: false, error: "invalid" };
  const post = await db.post.findFirst({ where: { id: parsed.data.postId, visibility: "PUBLIC" }, select: { id: true } });
  if (!post) return { ok: false, error: "not_found" };
  await db.comment.create({ data: { postId: post.id, authorId: user.id, body: parsed.data.body } });
  return { ok: true };
}

export async function deleteComment(commentId: string): Promise<CommentResult> {
  const user = await getCurrentUser();
  if (!user) return { ok: false, requiresAuth: true };
  // Authors can delete their own comments; post authors can moderate comments on their posts.
  const res = await db.comment.deleteMany({
    where: { id: id.parse(commentId), OR: [{ authorId: user.id }, { post: { authorId: user.id } }] },
  });
  return res.count ? { ok: true } : { ok: false, error: "not_found" };
}
