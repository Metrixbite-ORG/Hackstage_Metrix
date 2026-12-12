"use server";

import { z } from "zod";
import { getCurrentUser } from "@/lib/auth/session";
import { getFeed, getLikedPostIds, type FeedTab } from "@/server/services/content-queries";

/** Loads the next feed page (cursor-based). Public posts only; personalization needs a session. */
export async function loadMoreFeed(tab: FeedTab, cursor: string) {
  const user = await getCurrentUser();
  const t = z.enum(["for-you", "following", "recent"]).parse(tab);
  const page = await getFeed({ userId: user?.id, tab: user ? t : "recent", cursor: z.string().min(1).parse(cursor) });
  const liked = await getLikedPostIds(user?.id, page.posts.map((p) => p.id));
  return { ...page, likedIds: [...liked] };
}
