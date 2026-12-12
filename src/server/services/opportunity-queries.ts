import "server-only";
import type { Prisma } from "@/generated/prisma/client";
import type { OpportunityType } from "@/generated/prisma/enums";
import { db } from "@/lib/db";

export const opportunityCardInclude = {
  organization: { select: { id: true, slug: true, name: true, logoUrl: true, isVerified: true } },
  createdBy: { select: { name: true } },
  categories: { include: { category: { select: { name: true, slug: true } } } },
  skills: { include: { skill: { select: { name: true } } } },
  _count: { select: { applications: true } },
} satisfies Prisma.OpportunityInclude;

export type OpportunityCardRow = Prisma.OpportunityGetPayload<{ include: typeof opportunityCardInclude }>;

export type OpportunityFilters = {
  q?: string;
  type?: OpportunityType;
  category?: string;
  city?: string;
  remote?: boolean;
  page?: number;
};

export const OPPORTUNITY_PAGE_SIZE = 10;

export function publicOpportunityWhere(): Prisma.OpportunityWhereInput {
  return {
    status: "PUBLISHED",
    OR: [{ applicationDeadline: null }, { applicationDeadline: { gte: new Date() } }],
  };
}

export async function searchOpportunities(f: OpportunityFilters) {
  const page = Math.max(1, f.page ?? 1);
  const and: Prisma.OpportunityWhereInput[] = [publicOpportunityWhere()];
  if (f.q) {
    const contains = { contains: f.q.trim().slice(0, 100), mode: "insensitive" as const };
    and.push({ OR: [{ title: contains }, { description: contains }, { organization: { name: contains } }] });
  }
  if (f.type) and.push({ type: f.type });
  if (f.category) and.push({ categories: { some: { category: { OR: [{ slug: f.category }, { parent: { slug: f.category } }] } } } });
  if (f.city) and.push({ city: { equals: f.city, mode: "insensitive" } });
  if (f.remote) and.push({ workMode: { in: ["REMOTE", "HYBRID"] } });
  const where = { AND: and };
  const [total, items] = await Promise.all([
    db.opportunity.count({ where }),
    db.opportunity.findMany({
      where,
      orderBy: [{ createdAt: "desc" }, { id: "asc" }],
      skip: (page - 1) * OPPORTUNITY_PAGE_SIZE,
      take: OPPORTUNITY_PAGE_SIZE,
      include: opportunityCardInclude,
    }),
  ]);
  return { total, page, totalPages: Math.max(1, Math.ceil(total / OPPORTUNITY_PAGE_SIZE)), items };
}
