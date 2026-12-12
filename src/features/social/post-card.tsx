import Link from "next/link";
import type { PostCardData } from "@/server/services/content-queries";
import { formatRelative } from "@/lib/format";
import { labels } from "@/lib/i18n";
import { cn } from "@/lib/utils";
import { Avatar, Badge } from "@/components/ui/primitives";
import { MediaImage } from "@/components/shared";
import { LikeButton } from "./toggle-buttons";
import { CommentSection } from "./comments";

/** Feed/profile post. `expanded` (post page) shows the full text, every media item and opens the comments. */
export function PostCard({ post, liked, actions, expanded }: { post: PostCardData; liked?: boolean; actions?: React.ReactNode; expanded?: boolean }) {
  const first = post.media[0];
  const rest = expanded ? post.media.slice(1).filter((m) => m.type === "IMAGE") : [];
  return (
    <article className="break-inside-avoid overflow-hidden rounded-card border border-line bg-surface shadow-card">
      {first &&
        (first.type === "VIDEO" ? (
          <video src={first.url} controls preload="metadata" className="aspect-video w-full bg-night object-cover" />
        ) : first.type === "AUDIO" ? (
          <div className="p-4 pb-0">
            <audio src={first.url} controls preload="none" className="w-full" />
          </div>
        ) : (
          <MediaImage src={first.url} alt={first.title ?? post.author.name} aspect="aspect-[4/3]" />
        ))}
      {rest.length > 0 && (
        <div className="grid grid-cols-2 gap-1 p-1 sm:grid-cols-3">
          {rest.map((m) => (
            <MediaImage key={m.id} src={m.url} alt={m.title ?? post.author.name} aspect="aspect-square" />
          ))}
        </div>
      )}
      <div className="p-4">
        <div className="flex items-center gap-2.5">
          <Avatar src={post.author.avatarUrl} name={post.author.name} size="sm" />
          <div className="min-w-0 flex-1">
            {post.author.href ? (
              <Link href={post.author.href} className="block truncate text-sm font-bold text-ink hover:underline">
                {post.author.name}
              </Link>
            ) : (
              <p className="truncate text-sm font-bold text-ink">{post.author.name}</p>
            )}
            <Link href={`/posts/${post.id}`} className="text-xs text-ink-faint hover:underline">
              {formatRelative(post.createdAt)}
            </Link>
          </div>
          <Badge tone="neutral">{labels.postKind[post.kind]}</Badge>
        </div>
        <p className={cn("mt-3 leading-relaxed whitespace-pre-line text-ink-soft", expanded ? "text-base" : "line-clamp-5 text-sm")}>{post.body}</p>
        <div className="mt-3 flex items-start justify-between gap-2">
          <div className="min-w-0 flex-1">
            <CommentSection
              postId={post.id}
              comments={post.comments}
              count={post.commentCount}
              defaultOpen={expanded}
              leading={<LikeButton id={post.id} initial={liked} count={post.likeCount} />}
            />
          </div>
          {actions}
        </div>
      </div>
    </article>
  );
}
