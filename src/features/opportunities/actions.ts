"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { requireUser } from "@/lib/auth/session";
import { runAction, ok, type ActionResult } from "@/lib/actions";
import { t } from "@/lib/i18n";
import { toMinor } from "@/lib/format";
import { ApplicationStatus, BudgetType, OpportunityStatus, OpportunityType, WorkMode } from "@/generated/prisma/enums";
import {
  applyToOpportunity,
  changeOpportunityStatus,
  saveOpportunity,
  setApplicationStatus,
  toggleSavedApplicant,
  withdrawApplication,
} from "@/server/services/opportunities";
import { notifyMatchingTalents } from "@/server/matching/gig-finder";

const optionalDate = z
  .string()
  .optional()
  .transform((v) => (v ? new Date(`${v}T12:00:00Z`) : null));
const optionalText = (max: number) => z.string().trim().max(max, t.validation.maxLength).optional().transform((v) => v || null);
const optionalMoney = z
  .union([z.literal(""), z.coerce.number().positive(t.validation.positiveNumber).max(100_000_000)])
  .optional()
  .transform((v) => (v === "" || v == null ? null : toMinor(v)));

const opportunitySchema = z
  .object({
    organizationId: z.string().optional().transform((v) => v || null),
    eventId: z.string().optional().transform((v) => v || null),
    title: z.string().trim().min(5, t.validation.minLength).max(140, t.validation.maxLength),
    description: z.string().trim().min(20, t.validation.minLength).max(5000, t.validation.maxLength),
    type: z.enum(OpportunityType),
    workMode: z.enum(WorkMode),
    city: optionalText(80),
    startDate: optionalDate,
    endDate: optionalDate,
    durationText: optionalText(120),
    recurrence: optionalText(120),
    artistsNeeded: z.coerce.number().int().min(1).max(100),
    applicationDeadline: optionalDate,
    budgetType: z.enum(BudgetType),
    budgetMin: optionalMoney,
    budgetMax: optionalMoney,
    requirements: optionalText(2000),
    applicationInstructions: optionalText(1000),
    categoryIds: z.array(z.string()).max(5),
    skillIds: z.array(z.string()).max(10),
    status: z.enum(["DRAFT", "PUBLISHED"]),
  })
  .refine((v) => v.budgetMin == null || v.budgetMax == null || v.budgetMin <= v.budgetMax, {
    message: t.validation.budgetRange,
    path: ["budgetMax"],
  });

export type OpportunityFormInput = z.input<typeof opportunitySchema>;

export async function saveOpportunityAction(id: string | null, input: OpportunityFormInput): Promise<ActionResult<{ id: string }>> {
  return runAction(async () => {
    const user = await requireUser();
    const d = opportunitySchema.parse(input);
    const opp = await saveOpportunity(user.id, id, {
      ...d,
      budgetMinMinor: d.budgetMin,
      budgetMaxMinor: d.budgetMax,
    });
    if (opp.status === "PUBLISHED") await notifyMatchingTalents(opp.id).catch((err) => console.error("[gig-notify]", err));
    revalidatePath("/opportunities");
    revalidatePath("/app", "layout");
    return ok({ id: opp.id }, t.opportunities.saved);
  });
}

export async function changeOpportunityStatusAction(id: string, to: OpportunityStatus): Promise<ActionResult> {
  return runAction(async () => {
    const user = await requireUser();
    const opp = await changeOpportunityStatus(user.id, z.string().min(1).parse(id), z.enum(OpportunityStatus).parse(to));
    if (opp.status === "PUBLISHED") await notifyMatchingTalents(opp.id).catch((err) => console.error("[gig-notify]", err));
    revalidatePath("/app", "layout");
    revalidatePath("/opportunities");
    return ok(undefined, t.opportunities.statusChanged);
  });
}

const applySchema = z.object({
  opportunityId: z.string().min(1),
  message: z.string().trim().min(20, t.validation.minLength).max(3000, t.validation.maxLength),
  proposedPrice: optionalMoney,
  notes: optionalText(1000),
  mediaIds: z.array(z.string()).max(6),
});

export async function applyAction(input: z.input<typeof applySchema>): Promise<ActionResult> {
  return runAction(async () => {
    const user = await requireUser();
    const d = applySchema.parse(input);
    await applyToOpportunity(user.id, {
      opportunityId: d.opportunityId,
      message: d.message,
      proposedPriceMinor: d.proposedPrice,
      notes: d.notes,
      mediaIds: d.mediaIds,
    });
    revalidatePath(`/opportunities/${d.opportunityId}`);
    revalidatePath("/app/talent/applications");
    return ok(undefined, t.opportunities.applySuccess);
  });
}

export async function withdrawAction(applicationId: string): Promise<ActionResult> {
  return runAction(async () => {
    const user = await requireUser();
    await withdrawApplication(user.id, z.string().min(1).parse(applicationId));
    revalidatePath("/app/talent/applications");
    return ok(undefined, t.applications.withdrawn);
  });
}

export async function setApplicationStatusAction(applicationId: string, to: ApplicationStatus): Promise<ActionResult> {
  return runAction(async () => {
    const user = await requireUser();
    await setApplicationStatus(user.id, z.string().min(1).parse(applicationId), z.enum(ApplicationStatus).parse(to));
    revalidatePath("/app", "layout");
    return ok(undefined, t.opportunities.statusChanged);
  });
}

export async function toggleSavedApplicantAction(applicationId: string): Promise<ActionResult> {
  return runAction(async () => {
    const user = await requireUser();
    await toggleSavedApplicant(user.id, z.string().min(1).parse(applicationId));
    revalidatePath("/app", "layout");
    return ok(undefined);
  });
}
