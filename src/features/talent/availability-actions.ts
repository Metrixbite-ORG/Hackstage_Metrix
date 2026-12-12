"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { db } from "@/lib/db";
import { requireUser } from "@/lib/auth/session";
import { runAction, ok, type ActionResult } from "@/lib/actions";
import { t } from "@/lib/i18n";
import { NotFoundError, requireTalentProfile } from "@/server/permissions";

const day = z.string().regex(/^\d{4}-\d{2}-\d{2}$/, t.validation.invalid);

export async function addUnavailablePeriod(input: { start: string; end: string; note: string }): Promise<ActionResult> {
  return runAction(async () => {
    const user = await requireUser();
    const profile = await requireTalentProfile(user.id);
    const d = z.object({ start: day, end: day, note: z.string().trim().max(200) }).parse(input);
    const startDate = new Date(`${d.start}T00:00:00Z`);
    const endDate = new Date(`${d.end}T23:59:59Z`);
    if (endDate < startDate) return { ok: false, error: t.availability.invalidRange };
    await db.availabilityPeriod.create({ data: { talentProfileId: profile.id, startDate, endDate, note: d.note || null } });
    revalidatePath("/app/talent/availability");
    return ok(undefined, t.availability.added);
  });
}

export async function removeUnavailablePeriod(id: string): Promise<ActionResult> {
  return runAction(async () => {
    const user = await requireUser();
    const profile = await requireTalentProfile(user.id);
    const res = await db.availabilityPeriod.deleteMany({ where: { id: z.string().min(1).parse(id), talentProfileId: profile.id } });
    if (!res.count) throw new NotFoundError();
    revalidatePath("/app/talent/availability");
    return ok(undefined);
  });
}
