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
import { generateHighlights, generateOrgProfile, generateReply, generatePromoKit, generateShowcase, type OrgProfileDraft, type PromoKit, type ShowcaseCandidate, type ShowcaseSlide } from "@/server/ai/showcase";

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

export async function aiProfileBuilder(description: string, useMaterials = false) {
  return runAction(async () => {
    const { user, profile } = await talentContext();
    let materials = "";
    if (useMaterials) {
      // The artist's own existing work (titles, descriptions, tags) as extra context - never invented.
      const items = await showcaseCandidates(profile.id);
      materials = items.map((i) => [i.title, i.description, i.tags.join(", ")].filter(Boolean).join(" - ")).filter(Boolean).slice(0, 20).join("\n");
    }
    const desc = useMaterials && materials ? z.string().trim().max(3000).parse(description) : text(15, 3000).parse(description);
    const res = await generateProfileSuggestion(user.id, desc, profile.displayName, materials);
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

async function showcaseCandidates(talentProfileId: string): Promise<ShowcaseCandidate[]> {
  const items = await db.portfolioItem.findMany({
    where: { talentProfileId, isPublished: true, mediaAsset: { visibility: "PUBLIC", type: { in: ["IMAGE", "VIDEO"] } } },
    orderBy: [{ isFeatured: "desc" }, { sortOrder: "asc" }],
    take: 30,
    include: { mediaAsset: { select: { type: true, title: true, tags: true } } },
  });
  return items.map((i) => ({ id: i.id, type: i.mediaAsset.type, title: i.title ?? i.mediaAsset.title, description: i.description, tags: i.mediaAsset.tags, isFeatured: i.isFeatured }));
}

/** Builds a slideshow proposal from the artist's own published works. Fills the editor; saving is a separate explicit action. */
export async function aiShowcase(focus: string): AIAction<{ title: string; slides: ShowcaseSlide[] }> {
  return runAction(async () => {
    const { user, profile, facts } = await talentContext();
    const candidates = await showcaseCandidates(profile.id);
    if (!candidates.length) return { ok: false, error: t.showcase.needItems };
    return ok(await generateShowcase(user.id, facts, candidates, z.string().max(500).parse(focus)));
  });
}

export async function aiPromoKit(focus: string): AIAction<PromoKit> {
  return runAction(async () => {
    const { user, facts } = await talentContext();
    return ok(await generatePromoKit(user.id, facts, z.string().max(600).parse(focus)));
  });
}

/** Organization description draft (create and edit forms). Any signed-in user may draft; saving re-checks org permissions. */
export async function aiOrgProfile(input: { name: string; typeLabel: string; city: string; notes: string }): AIAction<OrgProfileDraft> {
  return runAction(async () => {
    const user = await requireUser();
    const data = z
      .object({ name: z.string().trim().min(2, t.ai.tooShort).max(120), typeLabel: z.string().max(80), city: z.string().max(80), notes: z.string().max(2000) })
      .parse(input);
    return ok(await generateOrgProfile(user.id, data));
  });
}

export async function aiHighlights(): AIAction<{ highlights: string[] }> {
  return runAction(async () => {
    const { user, facts } = await talentContext();
    return ok(await generateHighlights(user.id, facts));
  });
}

/** Reply draft for a conversation the user participates in. Fills the composer only - never sends. */
export async function aiReply(input: { conversationId: string; intent: string }): AIAction<{ reply: string }> {
  return runAction(async () => {
    const user = await requireUser();
    const d = z.object({ conversationId: z.string().min(1), intent: z.string().max(500) }).parse(input);
    const conversation = await db.conversation.findFirst({
      where: { id: d.conversationId, participants: { some: { userId: user.id } } },
      include: { participants: { include: { user: { select: { id: true, name: true } } } }, messages: { orderBy: { createdAt: "desc" }, take: 12 } },
    });
    if (!conversation) throw new NotFoundError();
    const other = conversation.participants.find((p) => p.userId !== user.id)?.user;
    return ok(
      await generateReply(user.id, {
        myName: user.name,
        otherName: other?.name ?? "",
        thread: conversation.messages.reverse().map((m) => ({ mine: m.senderId === user.id, body: m.body })),
        intent: d.intent,
      }),
    );
  });
}
