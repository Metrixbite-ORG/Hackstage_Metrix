import "server-only";
import type { Prisma } from "@/generated/prisma/client";
import { db } from "@/lib/db";
import { mediaUrl } from "@/server/storage/urls";

export const postInclude = {
  talentProfile: { select: { id: true, slug: true, displayName: true, avatarUrl: true } },
  organization: { select: { id: true, slug: true, name: true, logoUrl: true } },
  author: { select: { name: true } },
  media: {
    orderBy: { sortOrder: "asc" },
    include: { mediaAsset: { select: { id: true, storageKey: true, type: true, visibility: true, title: true } } },
  },
  comments: { orderBy: { createdAt: "desc" }, take: 3, include: { author: { select: { name: true } } } },
  _count: { select: { likes: true, comments: true } },
} satisfies Prisma.PostInclude;

type PostRow = Prisma.PostGetPayload<{ include: typeof postInclude }>;

export type PostCardData = {
  id: string;
  body: string;
  kind: PostRow["kind"];
  createdAt: Date;
  author: { name: string; href: string | null; avatarUrl: string | null };
  media: { id: string; url: string; type: string; title: string | null }[];
  likeCount: number;
  commentCount: number;
  comments: { id: string; body: string; authorName: string; authorId: string; createdAt: Date }[];
  isDemo: boolean;
};

export function toPostCard(p: PostRow): PostCardData {
  const author = p.talentProfile
    ? { name: p.talentProfile.displayName, href: `/talent/${p.talentProfile.slug}`, avatarUrl: p.talentProfile.avatarUrl }
    : p.organization
      ? { name: p.organization.name, href: `/organizations/${p.organization.slug}`, avatarUrl: p.organization.logoUrl }
      : { name: p.author.name, href: null, avatarUrl: null };
  return {
    id: p.id,
    body: p.body,
    kind: p.kind,
    createdAt: p.createdAt,
    author,
    // Only public media is ever rendered in public posts.
    media: p.media
      .filter((m) => m.mediaAsset.visibility === "PUBLIC")
      .map((m) => ({ id: m.mediaAsset.id, url: mediaUrl(m.mediaAsset), type: m.mediaAsset.type, title: m.mediaAsset.title })),
    likeCount: p._count.likes,
    commentCount: p._count.comments,
    comments: p.comments
      .map((c) => ({ id: c.id, body: c.body, authorName: c.author.name, authorId: c.authorId, createdAt: c.createdAt }))
      .reverse(),
    isDemo: p.isDemo,
  };
}

/** A single public post with up to 50 comments (post page). */
export async function getPublicPost(id: string) {
  const row = await db.post.findFirst({
    where: { id, visibility: "PUBLIC" },
    include: { ...postInclude, comments: { orderBy: { createdAt: "desc" }, take: 50, include: { author: { select: { name: true } } } } },
  });
  return row ? toPostCard(row) : null;
}

export async function listPublicPosts(opts: { take: number; talentProfileId?: string; cursor?: string }) {
  const rows = await db.post.findMany({
    where: { visibility: "PUBLIC", ...(opts.talentProfileId ? { talentProfileId: opts.talentProfileId } : {}) },
    orderBy: [{ createdAt: "desc" }, { id: "desc" }],
    take: opts.take,
    include: postInclude,
  });
  return rows.map(toPostCard);
}

export async function getLikedPostIds(userId: string | undefined, postIds: string[]) {
  if (!userId || !postIds.length) return new Set<string>();
  const likes = await db.like.findMany({ where: { userId, postId: { in: postIds } }, select: { postId: true } });
  return new Set(likes.map((l) => l.postId));
}

export const serviceCardInclude = {
  talentProfile: { select: { id: true, slug: true, displayName: true, avatarUrl: true, city: true, showCity: true } },
  category: { select: { name: true, slug: true } },
} satisfies Prisma.ServiceInclude;

export type ServiceCardRow = Prisma.ServiceGetPayload<{ include: typeof serviceCardInclude }>;

export type ServiceFilters = { q?: string; category?: string; maxPrice?: number; remote?: boolean; page?: number };
export const SERVICE_PAGE_SIZE = 12;

export async function searchServices(f: ServiceFilters) {
  const page = Math.max(1, f.page ?? 1);
  const and: Prisma.ServiceWhereInput[] = [{ status: "PUBLISHED" }, { talentProfile: { isPublished: true } }];
  if (f.q) {
    const contains = { contains: f.q.trim().slice(0, 100), mode: "insensitive" as const };
    and.push({ OR: [{ title: contains }, { description: contains }, { talentProfile: { displayName: contains } }] });
  }
  if (f.category) and.push({ category: { OR: [{ slug: f.category }, { parent: { slug: f.category } }] } });
  if (f.maxPrice) and.push({ basePriceMinor: { lte: Math.round(f.maxPrice * 100) } });
  if (f.remote) and.push({ remoteAvailable: true });
  const where = { AND: and };
  const [total, items] = await Promise.all([
    db.service.count({ where }),
    db.service.findMany({
      where,
      orderBy: [{ createdAt: "desc" }, { id: "asc" }],
      skip: (page - 1) * SERVICE_PAGE_SIZE,
      take: SERVICE_PAGE_SIZE,
      include: serviceCardInclude,
    }),
  ]);
  return { total, page, totalPages: Math.max(1, Math.ceil(total / SERVICE_PAGE_SIZE)), items };
}

export type FeedTab = "for-you" | "following" | "recent";
export const FEED_PAGE_SIZE = 10;

/**
 * Home feed. Ranking is deterministic and never boosted by popularity or subscriptions:
 * - following: posts by artists the user follows
 * - for-you: followed artists + artists in categories the user saved/follows (+ onboarding interests), newest first
 * - recent: all public posts
 */
export async function getFeed(opts: { userId?: string | null; tab: FeedTab; cursor?: string | null; take?: number }) {
  const take = opts.take ?? FEED_PAGE_SIZE;
  const base: Prisma.PostWhereInput = { visibility: "PUBLIC" };
  let where: Prisma.PostWhereInput = base;
  if (opts.userId && opts.tab !== "recent") {
    const [follows, favs, settings] = await Promise.all([
      db.follow.findMany({ where: { followerId: opts.userId }, select: { talentProfileId: true } }),
      db.favorite.findMany({ where: { userId: opts.userId, talentProfileId: { not: null } }, select: { talentProfileId: true } }),
      db.userSettings.findUnique({ where: { userId: opts.userId }, select: { interests: true } }),
    ]);
    const followed = follows.map((f) => f.talentProfileId);
    if (opts.tab === "following") {
      where = { ...base, talentProfileId: { in: followed } };
    } else {
      const known = [...new Set([...followed, ...favs.map((f) => f.talentProfileId!)])];
      const cats = known.length
        ? await db.talentCategory.findMany({ where: { talentProfileId: { in: known }, category: { kind: { in: ["SUBCATEGORY", "GENRE"] } } }, select: { categoryId: true } })
        : [];
      const interestCats = settings?.interests.length
        ? await db.category.findMany({ where: { slug: { in: settings.interests } }, select: { id: true } })
        : [];
      const categoryIds = [...new Set([...cats.map((c) => c.categoryId), ...interestCats.map((c) => c.id)])];
      const or: Prisma.PostWhereInput[] = [];
      if (followed.length) or.push({ talentProfileId: { in: followed } });
      if (categoryIds.length) or.push({ talentProfile: { categories: { some: { categoryId: { in: categoryIds } } } } });
      // No signals yet → everything recent (the feed is never empty for new users).
      where = or.length ? { ...base, OR: or } : base;
    }
  }
  const rows = await db.post.findMany({
    where,
    orderBy: [{ createdAt: "desc" }, { id: "desc" }],
    take: take + 1,
    ...(opts.cursor ? { cursor: { id: opts.cursor }, skip: 1 } : {}),
    include: postInclude,
  });
  const hasMore = rows.length > take;
  const posts = rows.slice(0, take).map(toPostCard);
  return { posts, nextCursor: hasMore ? posts[posts.length - 1]!.id : null };
}

export async function searchPosts(q: string, take = 12) {
  const contains = { contains: q.trim().slice(0, 100), mode: "insensitive" as const };
  const rows = await db.post.findMany({
    where: { visibility: "PUBLIC", OR: [{ body: contains }, { talentProfile: { displayName: contains } }] },
    orderBy: { createdAt: "desc" },
    take,
    include: postInclude,
  });
  return rows.map(toPostCard);
}
