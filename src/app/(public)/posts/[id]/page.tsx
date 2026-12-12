import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft } from "lucide-react";
import { getCurrentUser } from "@/lib/auth/session";
import { fmt, t } from "@/lib/i18n";
import { getLikedPostIds, getPublicPost } from "@/server/services/content-queries";
import { PostCard } from "@/features/social/post-card";

export async function generateMetadata({ params }: { params: Promise<{ id: string }> }): Promise<Metadata> {
  const post = await getPublicPost((await params).id);
  if (!post) return { title: t.posts.notFound };
  return { title: fmt(t.posts.pageTitle, { name: post.author.name }), description: post.body.slice(0, 160) };
}

/** Shareable post page: full text, all media and the complete comment thread. */
export default async function PostPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const [post, user] = await Promise.all([getPublicPost(id), getCurrentUser()]);
  if (!post) notFound();
  const liked = await getLikedPostIds(user?.id, [post.id]);
  return (
    <div className="container-page py-8">
      <div className="mx-auto max-w-2xl">
        <Link href={user ? "/app/posts" : "/explore"} className="mb-4 inline-flex items-center gap-1.5 text-sm font-semibold text-ink-muted hover:text-ink">
          <ArrowLeft className="size-4" /> {t.posts.backToFeed}
        </Link>
        <PostCard post={post} liked={liked.has(post.id)} expanded />
      </div>
    </div>
  );
}
