"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { db } from "@/lib/db";
import { requireUser } from "@/lib/auth/session";
import { runAction, ok, type ActionResult } from "@/lib/actions";
import { t } from "@/lib/i18n";
import { slugify, toMinor } from "@/lib/format";
import { NotFoundError, assertOrgPermission } from "@/server/permissions";
import { buildLineup } from "@/server/services/lineup";
import { computeLineupTotals, type CostKind } from "@/server/services/lineup-math";

const eventSchema = z.object({
  organizationId: z.string().min(1),
  name: z.string().trim().min(3, t.validation.minLength).max(140, t.validation.maxLength),
  description: z.string().trim().max(4000).optional(),
  eventType: z.string().trim().max(80).optional(),
  startDate: z.string().optional(),
  endDate: z.string().optional(),
  city: z.string().trim().max(80).optional(),
  venue: z.string().trim().max(140).optional(),
  audienceSize: z.coerce.number().int().min(0).max(1_000_000).optional().or(z.literal("").transform(() => undefined)),
  budgetRon: z.coerce.number().min(0).max(100_000_000).optional().or(z.literal("").transform(() => undefined)),
  visibility: z.enum(["PUBLIC", "PRIVATE"]),
});

export async function createEvent(input: z.input<typeof eventSchema>): Promise<ActionResult<{ id: string }>> {
  return runAction(async () => {
    const user = await requireUser();
    const d = eventSchema.parse(input);
    await assertOrgPermission(user.id, d.organizationId, "manageEvents");
    const root = slugify(d.name) || "eveniment";
    let slug = root;
    for (let i = 2; await db.event.findUnique({ where: { slug }, select: { id: true } }); i++) slug = `${root}-${i}`;
    const date = (v?: string) => (v ? new Date(`${v}T12:00:00Z`) : null);
    const event = await db.event.create({
      data: {
        organizationId: d.organizationId,
        createdById: user.id,
        slug,
        name: d.name,
        description: d.description || null,
        eventType: d.eventType || null,
        startDate: date(d.startDate),
        endDate: date(d.endDate),
        city: d.city || null,
        venue: d.venue || null,
        audienceSize: d.audienceSize ?? null,
        budgetMinor: d.budgetRon != null ? toMinor(d.budgetRon) : null,
        visibility: d.visibility,
      },
    });
    revalidatePath(`/app/organizations/${d.organizationId}/events`);
    return ok({ id: event.id }, t.events.created);
  });
}

async function loadEventForManager(userId: string, eventId: string) {
  const event = await db.event.findUnique({ where: { id: eventId } });
  if (!event || !event.organizationId) throw new NotFoundError();
  await assertOrgPermission(userId, event.organizationId, "manageEvents");
  return event;
}

export async function generateLineup(input: { eventId: string; brief: string; budgetRon: number | null }) {
  return runAction(async () => {
    const user = await requireUser();
    const d = z
      .object({ eventId: z.string().min(1), brief: z.string().trim().min(15, t.ai.tooShort).max(3000), budgetRon: z.number().min(0).max(100_000_000).nullable() })
      .parse(input);
    const event = await loadEventForManager(user.id, d.eventId);
    const result = await buildLineup({
      userId: user.id,
      brief: d.brief,
      budgetMinor: d.budgetRon != null ? toMinor(d.budgetRon) : event.budgetMinor,
      city: event.city,
      dates: event.startDate ? { start: event.startDate, end: event.endDate ?? event.startDate } : null,
    });
    return ok(result);
  });
}

const saveSchema = z.object({
  eventId: z.string().min(1),
  title: z.string().trim().min(2).max(120),
  brief: z.string().max(3000),
  budgetRon: z.number().min(0).max(100_000_000).nullable(),
  source: z.enum(["ai", "fallback"]),
  items: z
    .array(z.object({ positionLabel: z.string().min(1).max(80), categorySlug: z.string().nullable(), talentProfileId: z.string().nullable(), reason: z.string().max(300).nullable() }))
    .max(12),
});

/** Persists a lineup. Costs are recomputed server-side from published prices - never trusted from the client. */
export async function saveLineup(input: z.input<typeof saveSchema>): Promise<ActionResult<{ id: string }>> {
  return runAction(async () => {
    const user = await requireUser();
    const d = saveSchema.parse(input);
    const event = await loadEventForManager(user.id, d.eventId);
    const talentIds = d.items.map((i) => i.talentProfileId).filter((v): v is string => !!v);
    const services = await db.service.findMany({
      where: { talentProfileId: { in: talentIds }, status: "PUBLISHED", basePriceMinor: { not: null } },
      select: { talentProfileId: true, basePriceMinor: true, category: { select: { slug: true, parent: { select: { slug: true } } } } },
    });
    const items = d.items.map((i, n) => {
      const own = services.filter((s) => s.talentProfileId === i.talentProfileId);
      const relevant = own.filter((s) => !i.categorySlug || s.category?.slug === i.categorySlug || s.category?.parent?.slug === i.categorySlug);
      const pool = relevant.length ? relevant : own;
      const costMinor = i.talentProfileId && pool.length ? Math.min(...pool.map((s) => s.basePriceMinor!)) : null;
      const costKind: CostKind = costMinor == null ? "UNKNOWN" : "STARTING_PRICE";
      return { ...i, costMinor, costKind, sortOrder: n };
    });
    const budgetMinor = d.budgetRon != null ? toMinor(d.budgetRon) : event.budgetMinor;
    computeLineupTotals(items.map((i) => ({ filled: !!i.talentProfileId, costKind: i.costKind, costMinor: i.costMinor })), budgetMinor);
    const lineup = await db.eventLineup.create({
      data: {
        eventId: event.id,
        createdById: user.id,
        title: d.title,
        brief: d.brief || null,
        budgetMinor,
        source: d.source === "ai" ? "AI" : "FALLBACK",
        items: {
          create: items.map((i) => ({
            positionLabel: i.positionLabel,
            categorySlug: i.categorySlug,
            talentProfileId: i.talentProfileId,
            costKind: i.costKind,
            estimatedCostMinor: i.costMinor,
            reason: i.reason,
            sortOrder: i.sortOrder,
          })),
        },
      },
    });
    revalidatePath(`/app/organizations/${event.organizationId}/events/${event.id}`);
    return ok({ id: lineup.id }, t.lineup.saved);
  });
}
