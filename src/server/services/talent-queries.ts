import "server-only";
import type { Prisma } from "@/generated/prisma/client";
import { db } from "@/lib/db";
import { mediaUrl } from "@/server/storage/urls";

export const EMERGING_MAX_YEARS = 2;

/** Emerging = early-career by declared experience. Never a quality judgement. */
export function isEmerging(experienceYears: number | null | undefined) {
  return experienceYears == null || experienceYears <= EMERGING_MAX_YEARS;
}

export const talentCardInclude = {
  categories: { include: { category: true } },
  skills: { include: { skill: true }, take: 6 },
  services: {
    where: { status: "PUBLISHED" },
    select: { basePriceMinor: true, currency: true, pricingType: true },
  },
  portfolioItems: {
    where: { isPublished: true, mediaAsset: { visibility: "PUBLIC", type: "IMAGE" } },
    orderBy: [{ isFeatured: "desc" }, { sortOrder: "asc" }],
    take: 1,
    include: { mediaAsset: { select: { id: true, storageKey: true } } },
  },
  reviews: { select: { rating: true }, take: 200 },
} satisfies Prisma.TalentProfileInclude;

type TalentWithCard = Prisma.TalentProfileGetPayload<{ include: typeof talentCardInclude }>;

export type TalentCardData = {
  id: string;
  slug: string;
  displayName: string;
  headline: string | null;
  city: string | null;
  avatarUrl: string | null;
  coverUrl: string | null;
  primaryCategory: string | null;
  tags: string[];
  startingPriceMinor: number | null;
  currency: string;
  emerging: boolean;
  experienceYears: number | null;
  remoteAvailable: boolean;
  travelAvailable: boolean;
  rating: { average: number; count: number } | null;
  isDemo: boolean;
};

export function toTalentCard(p: TalentWithCard): TalentCardData {
  const primary =
    p.categories.find((c) => c.isPrimary && c.category.kind === "CATEGORY") ??
    p.categories.find((c) => c.category.kind !== "GENRE");
  const sub = p.categories.filter((c) => c.category.kind === "SUBCATEGORY").map((c) => c.category.name);
  const genres = p.categories.filter((c) => c.category.kind === "GENRE").map((c) => c.category.name);
  const prices = p.services.map((s) => s.basePriceMinor).filter((v): v is number => v != null);
  const featured = p.portfolioItems[0]?.mediaAsset;
  return {
    id: p.id,
    slug: p.slug,
    displayName: p.displayName,
    headline: p.headline,
    city: p.showCity ? p.city : null,
    avatarUrl: p.avatarUrl,
    coverUrl: featured ? mediaUrl(featured) : p.coverUrl,
    primaryCategory: primary?.category.name ?? null,
    tags: [...new Set([...sub, ...genres, ...p.skills.map((s) => s.skill.name)])].slice(0, 3),
    startingPriceMinor: prices.length ? Math.min(...prices) : null,
    currency: p.services[0]?.currency ?? "RON",
    emerging: isEmerging(p.experienceYears),
    experienceYears: p.showExperience ? p.experienceYears : null,
    remoteAvailable: p.remoteAvailable,
    travelAvailable: p.travelAvailable,
    rating: p.reviews.length ? { average: p.reviews.reduce((a, r) => a + r.rating, 0) / p.reviews.length, count: p.reviews.length } : null,
    isDemo: p.isDemo,
  };
}

export type TalentFilters = {
  q?: string;
  category?: string; // category slug (top-level or subcategory)
  genre?: string;
  city?: string;
  maxBudget?: number; // RON major units
  remote?: boolean;
  travel?: boolean;
  emerging?: boolean;
  /** "YYYY-MM-DD": hide artists who blocked that day or already have a confirmed collaboration then. */
  availableOn?: string;
  sort?: "recent" | "newest";
  page?: number;
};

export const TALENT_PAGE_SIZE = 12;

export function buildTalentWhere(f: TalentFilters): Prisma.TalentProfileWhereInput {
  const and: Prisma.TalentProfileWhereInput[] = [{ isPublished: true }, { user: { isSuspended: false } }];
  if (f.q) {
    const q = f.q.trim().slice(0, 100);
    const contains = { contains: q, mode: "insensitive" as const };
    and.push({
      OR: [
        { displayName: contains },
        { headline: contains },
        { bio: contains },
        { city: contains },
        { skills: { some: { skill: { name: contains } } } },
        { categories: { some: { category: { name: contains } } } },
        { services: { some: { status: "PUBLISHED", OR: [{ title: contains }, { description: contains }] } } },
        { portfolioItems: { some: { isPublished: true, mediaAsset: { visibility: "PUBLIC", OR: [{ title: contains }, { tags: { has: q.toLowerCase() } }] } } } },
      ],
    });
  }
  if (f.category) {
    and.push({
      categories: { some: { category: { OR: [{ slug: f.category }, { parent: { slug: f.category } }] } } },
    });
  }
  if (f.genre) and.push({ categories: { some: { category: { slug: f.genre } } } });
  if (f.city) and.push({ city: { equals: f.city, mode: "insensitive" }, showCity: true });
  if (f.maxBudget != null && f.maxBudget > 0) {
    and.push({ services: { some: { status: "PUBLISHED", basePriceMinor: { lte: Math.round(f.maxBudget * 100) } } } });
  }
  if (f.remote) and.push({ remoteAvailable: true });
  if (f.travel) and.push({ travelAvailable: true });
  if (f.emerging) and.push({ OR: [{ experienceYears: null }, { experienceYears: { lte: EMERGING_MAX_YEARS } }] });
  if (f.availableOn && /^\d{4}-\d{2}-\d{2}$/.test(f.availableOn)) {
    const dayStart = new Date(`${f.availableOn}T00:00:00Z`);
    const dayEnd = new Date(`${f.availableOn}T23:59:59Z`);
    if (!Number.isNaN(dayStart.getTime())) {
      and.push({ availability: { none: { startDate: { lte: dayEnd }, endDate: { gte: dayStart } } } });
      and.push({ bookings: { none: { status: { in: ["CONFIRMED", "AWAITING_PAYMENT", "IN_PROGRESS"] }, eventDate: { gte: dayStart, lte: dayEnd } } } });
    }
  }
  return { AND: and };
}

export async function searchTalents(f: TalentFilters) {
  const page = Math.max(1, f.page ?? 1);
  const where = buildTalentWhere(f);
  const orderBy: Prisma.TalentProfileOrderByWithRelationInput =
    f.sort === "newest" ? { createdAt: "desc" } : { lastActiveAt: "desc" };
  const [total, rows] = await Promise.all([
    db.talentProfile.count({ where }),
    db.talentProfile.findMany({
      where,
      orderBy: [orderBy, { id: "asc" }],
      skip: (page - 1) * TALENT_PAGE_SIZE,
      take: TALENT_PAGE_SIZE,
      include: talentCardInclude,
    }),
  ]);
  return { total, page, totalPages: Math.max(1, Math.ceil(total / TALENT_PAGE_SIZE)), items: rows.map(toTalentCard) };
}

export async function getTalentCardsByIds(ids: string[]) {
  if (!ids.length) return [];
  const rows = await db.talentProfile.findMany({
    where: { id: { in: ids }, isPublished: true },
    include: talentCardInclude,
  });
  const byId = new Map(rows.map((r) => [r.id, toTalentCard(r)]));
  return ids.map((id) => byId.get(id)).filter((v): v is TalentCardData => !!v);
}

export async function listTalentCards(where: Prisma.TalentProfileWhereInput, take: number, orderBy?: Prisma.TalentProfileOrderByWithRelationInput) {
  const rows = await db.talentProfile.findMany({
    where: { AND: [{ isPublished: true }, where] },
    orderBy: orderBy ?? { lastActiveAt: "desc" },
    take,
    include: talentCardInclude,
  });
  return rows.map(toTalentCard);
}

export async function getTaxonomy() {
  const categories = await db.category.findMany({ orderBy: [{ sortOrder: "asc" }, { name: "asc" }] });
  return {
    top: categories.filter((c) => c.kind === "CATEGORY"),
    sub: categories.filter((c) => c.kind === "SUBCATEGORY"),
    genres: categories.filter((c) => c.kind === "GENRE"),
    all: categories,
  };
}

export async function getTalentCities() {
  const rows = await db.talentProfile.findMany({
    where: { isPublished: true, showCity: true, city: { not: null } },
    select: { city: true },
    distinct: ["city"],
    orderBy: { city: "asc" },
  });
  return rows.map((r) => r.city!).filter(Boolean);
}

export async function getFavoriteSets(userId: string | undefined) {
  if (!userId) return { talents: new Set<string>(), services: new Set<string>() };
  const favs = await db.favorite.findMany({ where: { userId }, select: { talentProfileId: true, serviceId: true } });
  return {
    talents: new Set(favs.map((f) => f.talentProfileId).filter((v): v is string => !!v)),
    services: new Set(favs.map((f) => f.serviceId).filter((v): v is string => !!v)),
  };
}

/**
 * Personalized suggestions from the categories of artists the user saved or follows.
 * Excludes the user's own profile and artists they already saved. Popularity is not a factor.
 */
export async function recommendedTalentsFor(userId: string, take = 4) {
  const [favs, follows] = await Promise.all([
    db.favorite.findMany({ where: { userId, talentProfileId: { not: null } }, select: { talentProfileId: true } }),
    db.follow.findMany({ where: { followerId: userId }, select: { talentProfileId: true } }),
  ]);
  const known = [...new Set([...favs.map((f) => f.talentProfileId!), ...follows.map((f) => f.talentProfileId)])];
  if (!known.length) return [];
  const cats = await db.talentCategory.findMany({
    where: { talentProfileId: { in: known }, category: { kind: { in: ["SUBCATEGORY", "GENRE"] } } },
    select: { categoryId: true },
  });
  const categoryIds = [...new Set(cats.map((c) => c.categoryId))];
  if (!categoryIds.length) return [];
  return listTalentCards({ id: { notIn: known }, userId: { not: userId }, categories: { some: { categoryId: { in: categoryIds } } } }, take);
}
