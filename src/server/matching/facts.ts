import "server-only";
import type { Prisma } from "@/generated/prisma/client";
import type { OpportunityFacts, TalentFacts } from "./scoring";
import { normalizeText } from "./text";

export const talentFactsInclude = {
  categories: { include: { category: { include: { parent: { select: { slug: true } } } } } },
  skills: { include: { skill: { select: { name: true } } } },
  services: { where: { status: "PUBLISHED" }, select: { title: true, basePriceMinor: true } },
  portfolioItems: {
    where: { isPublished: true },
    take: 12,
    select: { title: true, mediaAsset: { select: { tags: true, title: true } } },
  },
} satisfies Prisma.TalentProfileInclude;

export type TalentForFacts = Prisma.TalentProfileGetPayload<{ include: typeof talentFactsInclude }>;

export function talentFacts(p: TalentForFacts): TalentFacts {
  const slugs = new Set<string>();
  const tops = new Set<string>();
  for (const { category } of p.categories) {
    slugs.add(category.slug);
    if (category.kind === "CATEGORY") tops.add(category.slug);
    if (category.kind === "SUBCATEGORY" && category.parent) {
      tops.add(category.parent.slug);
      slugs.add(category.parent.slug);
    }
  }
  const prices = p.services.map((s) => s.basePriceMinor).filter((v): v is number => v != null);
  const text = [
    p.displayName,
    p.headline,
    p.bio,
    ...p.skills.map((s) => s.skill.name),
    ...p.categories.map((c) => c.category.name),
    ...p.services.map((s) => s.title),
    ...p.portfolioItems.flatMap((i) => [i.title ?? "", i.mediaAsset.title ?? "", ...i.mediaAsset.tags]),
  ]
    .filter(Boolean)
    .join(" ");
  return {
    categorySlugs: [...slugs],
    topCategorySlugs: [...tops],
    skillNames: p.skills.map((s) => s.skill.name),
    city: p.showCity ? p.city : null,
    remoteAvailable: p.remoteAvailable,
    travelAvailable: p.travelAvailable,
    minPriceMinor: prices.length ? Math.min(...prices) : null,
    searchableText: normalizeText(text),
    preferredOpportunityTypes: p.preferredOpportunityTypes,
  };
}

export const opportunityFactsInclude = {
  categories: { include: { category: { include: { parent: { select: { slug: true } } } } } },
  skills: { include: { skill: { select: { name: true } } } },
} satisfies Prisma.OpportunityInclude;

export type OpportunityForFacts = Prisma.OpportunityGetPayload<{ include: typeof opportunityFactsInclude }>;

export function opportunityFacts(o: OpportunityForFacts): OpportunityFacts {
  const slugs = new Set<string>();
  const tops = new Set<string>();
  for (const { category } of o.categories) {
    slugs.add(category.slug);
    if (category.kind === "CATEGORY") tops.add(category.slug);
    if (category.parent) tops.add(category.parent.slug);
  }
  return {
    categorySlugs: [...slugs],
    topCategorySlugs: [...tops],
    skillNames: o.skills.map((s) => s.skill.name),
    city: o.city,
    workMode: o.workMode,
    budgetType: o.budgetType,
    budgetMinMinor: o.budgetMinMinor,
    budgetMaxMinor: o.budgetMaxMinor,
    type: o.type,
    searchableText: normalizeText(`${o.title} ${o.description} ${o.requirements ?? ""}`),
  };
}
