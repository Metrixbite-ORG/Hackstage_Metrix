"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { db } from "@/lib/db";
import { requireUser } from "@/lib/auth/session";
import { runAction, ok, type ActionResult } from "@/lib/actions";
import { t } from "@/lib/i18n";
import { NotFoundError, requireTalentProfile } from "@/server/permissions";
import { PostKind } from "@/generated/prisma/enums";

const postSchema = z.object({
  body: z.string().trim().min(3, t.validation.minLength).max(3000, t.validation.maxLength),
  kind: z.enum(PostKind),
  mediaIds: z.array(z.string()).max(6),
});

export async function createPost(input: z.input<typeof postSchema>): Promise<ActionResult<{ id: string }>> {
  return runAction(async () => {
    const user = await requireUser();
    const profile = await requireTalentProfile(user.id);
    const data = postSchema.parse(input);
    // Only the author's own media may be attached.
    const media = await db.mediaAsset.findMany({ where: { id: { in: data.mediaIds }, ownerId: user.id }, select: { id: true } });
    const post = await db.post.create({
      data: {
        authorId: user.id,
        talentProfileId: profile.id,
        body: data.body,
        kind: data.kind,
        media: { create: media.map((m, i) => ({ mediaAssetId: m.id, sortOrder: i })) },
      },
    });
    await db.talentProfile.update({ where: { id: profile.id }, data: { lastActiveAt: new Date() } });
    revalidatePath("/app/talent/posts");
    revalidatePath("/explore");
    return ok({ id: post.id }, t.posts.published);
  });
}

export async function deletePost(id: string): Promise<ActionResult> {
  return runAction(async () => {
    const user = await requireUser();
    const res = await db.post.deleteMany({ where: { id: z.string().min(1).parse(id), authorId: user.id } });
    if (!res.count) throw new NotFoundError();
    revalidatePath("/app/talent/posts");
    return ok(undefined, t.posts.deleted);
  });
}
