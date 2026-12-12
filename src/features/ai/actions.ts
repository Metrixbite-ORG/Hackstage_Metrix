"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { db } from "@/lib/db";
import { requireUser } from "@/lib/auth/session";
import { runAction, ok, type ActionResult } from "@/lib/actions";
import { t } from "@/lib/i18n";
import { toMinor } from "@/lib/format";
import { NotFoundError, requireTalentProfile } from "@/server/permissions";
import {
  generateApplicationMessage,
  generateBio,
  generateCareerAdvice,
  generateOpportunityDrafts,
  generatePortfolioItemText,
  generatePost,
  generateProfileSuggestion,
  generateServiceDraft,
  type ProfileFacts,
  type ServiceDraft,
} from "@/server/ai/features";
import type { AIResult } from "@/server/ai/run";

async function talentContext() {
  const user = await requireUser();
  const profile = await requireTalentProfile(user.id);
  const full = await db.talentProfile.findUniqueOrThrow({
    where: { id: profile.id },
    include: {
      categories: { include: { category: true } },
      skills: { include: { skill: true } },
      services: { where: { status: "PUBLISHED" }, select: { title: true } },
    },
  });
  const facts: ProfileFacts = {
    displayName: full.displayName,
    headline: full.headline,
    bio: full.bio,
    city: full.city,
    experienceYears: full.experienceYears,
    categories: full.categories.map((c) => c.category.name),
    skills: full.skills.map((s) => s.skill.name),
    achievements: full.achievements,
    services: full.services.map((s) => s.title),
  };
  return { user, profile: full, facts };
}

const text = (min: number, max: number) => z.string().trim().min(min, t.ai.tooShort).max(max, t.validation.maxLength);
const tone = z.enum(["professional", "warm", "energetic", "minimal"]);
const toneLabel = (v: z.infer<typeof tone>) => t.studio.tones[v];

type AIAction<T> = Promise<ActionResult<AIResult<T>>>;

export async function aiProfileBuilder(description: string) {
  return runAction(async () => {
    const { user, profile } = await talentContext();
    const res = await generateProfileSuggestion(user.id, text(15, 3000).parse(description), profile.displayName);
    const index = await db.category.findMany({ where: { slug: { in: [...res.data.categorySlugs, ...res.data.genreSlugs] } }, select: { slug: true, name: true } });
    return ok({ ...res, categoryNames: index });
  });
}

export async function aiBio(input: { tone: string; extra: string }): AIAction<{ bio: string }> {
  return runAction(async () => {
    const { user, facts } = await talentContext();
    const data = z.object({ tone, extra: z.string().max(1500) }).parse(input);
    return ok(await generateBio(user.id, facts, toneLabel(data.tone), data.extra));
  });
}

export async function aiPost(input: { topic: string; tone: string }): AIAction<{ body: string; hashtags: string[] }> {
  return runAction(async () => {
    const { user, facts } = await talentContext();
    const data = z.object({ tone, topic: text(10, 800) }).parse(input);
    return ok(await generatePost(user.id, facts, data.topic, toneLabel(data.tone)));
  });
}

export async function aiService(description: string): AIAction<ServiceDraft> {
  return runAction(async () => {
    const { user } = await talentContext();
    return ok(await generateServiceDraft(user.id, text(15, 2000).parse(description)));
  });
}

export async function aiCareer() {
  return runAction(async () => {
    const { user, profile, facts } = await talentContext();
    const [portfolio, services, posts, applications] = await Promise.all([
      db.portfolioItem.count({ where: { talentProfileId: profile.id, isPublished: true } }),
      db.service.count({ where: { talentProfileId: profile.id, status: "PUBLISHED" } }),
      db.post.count({ where: { talentProfileId: profile.id } }),
      db.application.count({ where: { talentProfileId: profile.id } }),
    ]);
    return ok(
      await generateCareerAdvice(user.id, facts, { portfolio, services, posts, applications, hasAvatar: !!profile.avatarUrl, published: profile.isPublished }),
    );
  });
}

export async function aiPortfolioItem(input: { itemId: string; context: string }) {
  return runAction(async () => {
    const { user, profile, facts } = await talentContext();
    const data = z.object({ itemId: z.string().min(1), context: z.string().max(1200) }).parse(input);
    const item = await db.portfolioItem.findFirst({ where: { id: data.itemId, talentProfileId: profile.id }, include: { mediaAsset: true } });
    if (!item) throw new NotFoundError();
    return ok(await generatePortfolioItemText(user.id, facts, { title: item.title ?? item.mediaAsset.title, tags: item.mediaAsset.tags }, data.context));
  });
}

/** Saves a reviewed AI service draft as a DRAFT service - never published automatically. */
export async function createServiceFromDraft(draft: ServiceDraft): Promise<ActionResult<{ id: string }>> {
  return runAction(async () => {
    const { profile } = await talentContext();
    const d = z
      .object({
        title: z.string().trim().min(4).max(120),
        description: z.string().trim().min(10).max(4000),
        pricingType: z.enum(["FIXED", "HOURLY", "STARTING_AT", "PER_EVENT", "CUSTOM_QUOTE"]),
        basePriceRon: z.number().positive().nullable(),
        durationText: z.string().max(120).nullable(),
        deliverables: z.array(z.string().max(160)).max(8),
        cancellationTerms: z.string().max(300).nullable(),
        categorySlug: z.string().nullable(),
      })
      .parse(draft);
    const category = d.categorySlug ? await db.category.findUnique({ where: { slug: d.categorySlug } }) : null;
    const service = await db.service.create({
      data: {
        talentProfileId: profile.id,
        title: d.title,
        description: d.description,
        pricingType: d.basePriceRon == null ? "CUSTOM_QUOTE" : d.pricingType,
        basePriceMinor: d.basePriceRon == null ? null : toMinor(d.basePriceRon),
        durationText: d.durationText,
        deliverables: d.deliverables,
        cancellationTerms: d.cancellationTerms,
        categoryId: category?.id ?? null,
        status: "DRAFT",
      },
    });
    revalidatePath("/app/talent/services");
    return ok({ id: service.id }, t.studio.serviceDraftCreated);
  });
}

export async function aiOpportunityDrafts(description: string) {
  return runAction(async () => {
    const user = await requireUser();
    return ok(await generateOpportunityDrafts(user.id, text(15, 3000).parse(description)));
  });
}

export async function aiApplicationMessage(opportunityId: string): AIAction<{ message: string }> {
  return runAction(async () => {
    const { user, facts } = await talentContext();
    const opp = await db.opportunity.findFirst({ where: { id: z.string().min(1).parse(opportunityId), status: "PUBLISHED" } });
    if (!opp) throw new NotFoundError();
    return ok(await generateApplicationMessage(user.id, facts, { title: opp.title, description: opp.description }));
  });
}
