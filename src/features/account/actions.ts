"use server";

import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { z } from "zod";
import { db } from "@/lib/db";
import { requireUser } from "@/lib/auth/session";
import { WORKSPACE_COOKIE, workspaceHome, type Workspace } from "@/lib/workspace";
import { runAction, ok, type ActionResult } from "@/lib/actions";
import { slugify } from "@/lib/format";
import { t } from "@/lib/i18n";
import { ONBOARDING_INTENTS } from "@/config/onboarding";
import { OrganizationType } from "@/generated/prisma/enums";
import { listTalentCards, type TalentCardData } from "@/server/services/talent-queries";

const cookieOpts = {
  httpOnly: true,
  sameSite: "lax" as const,
  path: "/",
  secure: process.env.NODE_ENV === "production" && (process.env.APP_URL ?? "").startsWith("https://"),
  maxAge: 60 * 60 * 24 * 365,
};

async function setWorkspace(ws: Workspace) {
  const value = ws.kind === "personal" ? "personal" : ws.kind === "talent" ? "talent" : `org:${ws.organizationId}`;
  (await cookies()).set(WORKSPACE_COOKIE, value, cookieOpts);
}

/** Switches the active workspace after validating the user really has that capability. */
export async function switchWorkspace(target: string) {
  const user = await requireUser();
  let ws: Workspace = { kind: "personal" };
  if (target === "talent" && user.talentProfile) {
    ws = { kind: "talent", talentProfileId: user.talentProfile.id };
  } else if (target.startsWith("org:")) {
    const m = user.memberships.find((x) => x.organizationId === target.slice(4));
    if (m) ws = { kind: "org", organizationId: m.organizationId, organizationName: m.organization.name, role: m.role };
  }
  await setWorkspace(ws);
  redirect(workspaceHome(ws));
}

async function uniqueTalentSlug(base: string) {
  const root = slugify(base) || "artist";
  for (let i = 0; i < 50; i++) {
    const candidate = i === 0 ? root : `${root}-${i + 1}`;
    const exists = await db.talentProfile.findUnique({ where: { slug: candidate }, select: { id: true } });
    if (!exists) return candidate;
  }
  return `${root}-${Date.now().toString(36)}`;
}

/** Activates Talent capabilities on the same account (no separate login). */
export async function activateTalent() {
  const user = await requireUser("/app/talent");
  if (!user.talentProfile) {
    const profile = await db.talentProfile.create({
      data: {
        userId: user.id,
        displayName: user.name,
        slug: await uniqueTalentSlug(user.name),
        city: user.settings?.city ?? null,
        languages: ["Română"],
      },
    });
    await setWorkspace({ kind: "talent", talentProfileId: profile.id });
  } else {
    await setWorkspace({ kind: "talent", talentProfileId: user.talentProfile.id });
  }
  redirect("/app/talent/profile?welcome=1");
}

const orgSchema = z.object({
  name: z.string().trim().min(2, t.validation.minLength).max(80, t.validation.maxLength),
  type: z.enum(OrganizationType),
  description: z.string().trim().max(2000, t.validation.maxLength).optional(),
  city: z.string().trim().max(80).optional(),
  website: z.union([z.literal(""), z.url(t.validation.invalidUrl)]).optional(),
});

export async function createOrganization(input: z.input<typeof orgSchema>): Promise<ActionResult<{ id: string }>> {
  return runAction(async () => {
    const user = await requireUser();
    const data = orgSchema.parse(input);
    const root = slugify(data.name) || "organizatie";
    let slug = root;
    for (let i = 2; await db.organization.findUnique({ where: { slug }, select: { id: true } }); i++) slug = `${root}-${i}`;
    // Organization and owner membership are created atomically.
    const org = await db.organization.create({
      data: {
        name: data.name,
        type: data.type,
        description: data.description || null,
        city: data.city || null,
        website: data.website || null,
        slug,
        createdById: user.id,
        members: { create: { userId: user.id, role: "OWNER" } },
      },
    });
    await setWorkspace({ kind: "org", organizationId: org.id, organizationName: org.name, role: "OWNER" });
    revalidatePath("/app", "layout");
    return ok({ id: org.id }, t.organizations.created);
  });
}

const onboardingSchema = z.object({
  intents: z.array(z.enum(ONBOARDING_INTENTS)).max(ONBOARDING_INTENTS.length),
  interests: z.array(z.string().trim().max(60)).max(30).default([]),
});

/** Onboarding step 2: artists to follow for the chosen interests (category / genre slugs). */
export async function onboardingSuggestions(slugs: string[]): Promise<ActionResult<{ talents: TalentCardData[] }>> {
  return runAction(async () => {
    const user = await requireUser();
    const clean = z.array(z.string().trim().max(60)).max(30).parse(slugs);
    const talents = await listTalentCards(
      { userId: { not: user.id }, ...(clean.length ? { categories: { some: { category: { slug: { in: clean } } } } } : {}) },
      6,
    );
    return ok({ talents });
  });
}

export async function completeOnboarding(input: z.input<typeof onboardingSchema>) {
  const user = await requireUser();
  const { intents, interests } = onboardingSchema.parse(input);
  await db.userSettings.upsert({
    where: { userId: user.id },
    update: { intents, interests, onboardingCompleted: true },
    create: { userId: user.id, intents, interests, onboardingCompleted: true, adultConfirmed: true },
  });
  // Everyone lands on the feed; intents only tailor the welcome card - never permissions.
  redirect("/app/posts?welcome=1");
}

const settingsSchema = z.object({
  name: z.string().trim().min(2, t.validation.minLength).max(80),
  city: z.string().trim().max(80).optional(),
  notifyNewOpportunities: z.boolean(),
  intents: z.array(z.enum(ONBOARDING_INTENTS)),
});

export async function updateSettings(input: z.input<typeof settingsSchema>): Promise<ActionResult> {
  return runAction(async () => {
    const user = await requireUser();
    const data = settingsSchema.parse(input);
    await db.$transaction([
      db.user.update({ where: { id: user.id }, data: { name: data.name } }),
      db.userSettings.upsert({
        where: { userId: user.id },
        update: { city: data.city || null, notifyNewOpportunities: data.notifyNewOpportunities, intents: data.intents },
        create: {
          userId: user.id,
          city: data.city || null,
          notifyNewOpportunities: data.notifyNewOpportunities,
          intents: data.intents,
          onboardingCompleted: true,
        },
      }),
    ]);
    revalidatePath("/app", "layout");
    return ok(undefined, t.settings.saved);
  });
}

/** Called right after sign-up to persist the adult confirmation and initial settings. */
export async function initializeAccount() {
  const user = await requireUser();
  await db.userSettings.upsert({
    where: { userId: user.id },
    update: {},
    create: { userId: user.id, adultConfirmed: true, intents: [] },
  });
}
