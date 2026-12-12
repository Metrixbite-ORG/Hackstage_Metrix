import { PenSquare } from "lucide-react";
import { requireTalent } from "@/lib/auth/talent";
import { db } from "@/lib/db";
import { t } from "@/lib/i18n";
import { mediaUrl } from "@/server/storage/urls";
import { postInclude, toPostCard } from "@/server/services/content-queries";
import { EmptyState, PageHeader } from "@/components/shared";
import { PostCard } from "@/features/social/post-card";
import { DeletePostButton, PostComposer } from "@/features/posts/post-composer";

export default async function TalentPostsPage() {
  const { profile, user } = await requireTalent("/app/talent/posts");
  const [rows, images] = await Promise.all([
    db.post.findMany({ where: { talentProfileId: profile.id }, orderBy: { createdAt: "desc" }, take: 50, include: postInclude }),
    db.mediaAsset.findMany({ where: { ownerId: user.id, type: "IMAGE", visibility: "PUBLIC" }, orderBy: { createdAt: "desc" }, take: 20 }),
  ]);
  const posts = rows.map(toPostCard);
  return (
    <div className="space-y-8">
      <PageHeader title={t.posts.title} subtitle={t.posts.subtitle} />
      <PostComposer images={images.map((m) => ({ id: m.id, url: mediaUrl(m) }))} />
      {posts.length ? (
        <div className="columns-1 gap-5 space-y-5 md:columns-2">
          {posts.map((p) => (
            <PostCard key={p.id} post={p} actions={<DeletePostButton id={p.id} />} />
          ))}
        </div>
      ) : (
        <EmptyState icon={PenSquare} title={t.posts.empty} />
      )}
    </div>
  );
}
