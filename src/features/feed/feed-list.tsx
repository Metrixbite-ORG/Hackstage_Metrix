"use client";
import { Fragment, useState, useTransition } from "react";
import { Loader2 } from "lucide-react";
import type { FeedTab, PostCardData } from "@/server/services/content-queries";
import { t } from "@/lib/i18n";
import { Button } from "@/components/ui/button";
import { PostCard } from "@/features/social/post-card";
import { loadMoreFeed } from "./actions";

/** Feed column: initial server page + "load more", with discovery modules interleaved every few posts. */
export function FeedList({
  tab,
  initial,
  initialCursor,
  initialLiked,
  modules,
  every = 4,
}: {
  tab: FeedTab;
  initial: PostCardData[];
  initialCursor: string | null;
  initialLiked: string[];
  modules: React.ReactNode[];
  every?: number;
}) {
  const [posts, setPosts] = useState(initial);
  const [cursor, setCursor] = useState(initialCursor);
  const [liked, setLiked] = useState(new Set(initialLiked));
  const [pending, start] = useTransition();

  return (
    <div className="space-y-5">
      {posts.map((p, i) => (
        <Fragment key={p.id}>
          <PostCard post={p} liked={liked.has(p.id)} />
          {(i + 1) % every === 0 && modules[(i + 1) / every - 1]}
        </Fragment>
      ))}
      {posts.length < every && modules.slice(0, 2)}
      {cursor ? (
        <div className="flex justify-center">
          <Button
            variant="secondary"
            disabled={pending}
            onClick={() =>
              start(async () => {
                const next = await loadMoreFeed(tab, cursor);
                setPosts((p) => [...p, ...next.posts.filter((n) => !p.some((x) => x.id === n.id))]);
                setLiked((l) => new Set([...l, ...next.likedIds]));
                setCursor(next.nextCursor);
              })
            }
          >
            {pending && <Loader2 className="animate-spin" />} {t.feed.loadMore}
          </Button>
        </div>
      ) : (
        posts.length > 0 && <p className="py-4 text-center text-sm text-ink-faint">{t.feed.end}</p>
      )}
    </div>
  );
}
