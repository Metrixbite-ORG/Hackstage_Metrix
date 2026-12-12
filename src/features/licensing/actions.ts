"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { requireUser } from "@/lib/auth/session";
import { runAction, ok, type ActionResult } from "@/lib/actions";
import { t } from "@/lib/i18n";
import { splitList, toMinor } from "@/lib/format";
import { RightsCategory, RightsCheckStatus } from "@/generated/prisma/enums";
import { assertOrgPermission } from "@/server/permissions";
import { mediaUrl } from "@/server/storage/urls";
import {
  activateLicense,
  campaignDraftSchema,
  createCampaign,
  findCampaignContent,
  generateCampaignDraft,
  markCompensationPaid,
  respondToTerms,
  sendLicenseRequest,
  toggleCandidate,
  updateRightsCheck,
  type TermsInput,
} from "@/server/services/licensing";

const date = z.string().regex(/^\d{4}-\d{2}-\d{2}$/, t.validation.invalid).transform((v) => new Date(`${v}T12:00:00Z`));

const termsSchema = z.object({
  intendedUsage: z.string().trim().min(5, t.validation.minLength).max(500),
  platforms: z.string().max(300),
  paidAdvertising: z.boolean(),
  territory: z.string().trim().min(2, t.validation.minLength).max(80),
  startDate: date,
  endDate: date,
  editingAllowed: z.boolean(),
  attribution: z.string().trim().max(200).optional(),
  compensationRon: z.coerce.number().min(0).max(1_000_000),
  additionalTerms: z.string().trim().max(1500).optional(),
});
export type TermsFormInput = z.input<typeof termsSchema>;

function toTerms(d: z.infer<typeof termsSchema>): TermsInput {
  return {
    intendedUsage: d.intendedUsage,
    platforms: splitList(d.platforms, 8),
    paidAdvertising: d.paidAdvertising,
    territory: d.territory,
    startDate: d.startDate,
    endDate: d.endDate,
    editingAllowed: d.editingAllowed,
    attribution: d.attribution || null,
    compensationMinor: toMinor(d.compensationRon),
    additionalTerms: d.additionalTerms || null,
  };
}

export async function aiCampaignDraft(organizationId: string, brief: string) {
  return runAction(async () => {
    const user = await requireUser();
    await assertOrgPermission(user.id, z.string().min(1).parse(organizationId), "manageCampaigns");
    return ok(await generateCampaignDraft(user.id, z.string().trim().min(15, t.ai.tooShort).max(3000).parse(brief)));
  });
}

const campaignSchema = campaignDraftSchema.extend({
  organizationId: z.string().min(1),
  name: z.string().trim().min(3, t.validation.minLength).max(120),
  eventId: z.string().optional().transform((v) => v || null),
  budgetRon: z.coerce.number().min(0).max(100_000_000).optional().nullable(),
  deadline: z.string().optional().transform((v) => (v ? new Date(`${v}T12:00:00Z`) : null)),
  brief: z.string().max(3000).optional().transform((v) => v || null),
});

export async function createCampaignAction(input: z.input<typeof campaignSchema>): Promise<ActionResult<{ id: string }>> {
  return runAction(async () => {
    const user = await requireUser();
    const d = campaignSchema.parse(input);
    const c = await createCampaign(user.id, d.organizationId, { ...d, budgetMinor: d.budgetRon ? toMinor(d.budgetRon) : null });
    revalidatePath(`/app/organizations/${d.organizationId}/campaigns`);
    return ok({ id: c.id }, t.campaigns.created);
  });
}

export async function searchCampaignContent(campaignId: string, query: string) {
  return runAction(async () => {
    const user = await requireUser();
    const results = await findCampaignContent(user.id, z.string().min(1).parse(campaignId), z.string().max(500).parse(query));
    return ok(
      results.map((r) => ({
        submissionId: r.submission.id,
        url: mediaUrl(r.submission.mediaAsset, "thumb"),
        type: r.submission.mediaAsset.type,
        description: r.submission.description,
        eventName: r.submission.event.name,
        contributor: r.submission.contributor.name,
        openToLicensing: r.submission.openToLicensing,
        score: r.score,
        flags: r.flags,
      })),
    );
  });
}

export async function toggleCandidateAction(campaignId: string, submissionId: string): Promise<ActionResult<{ saved: boolean }>> {
  return runAction(async () => {
    const user = await requireUser();
    const saved = await toggleCandidate(user.id, z.string().min(1).parse(campaignId), z.string().min(1).parse(submissionId));
    revalidatePath("/app", "layout");
    return ok({ saved });
  });
}

export async function sendLicenseRequestAction(campaignId: string, submissionId: string, terms: TermsFormInput): Promise<ActionResult<{ id: string }>> {
  return runAction(async () => {
    const user = await requireUser();
    const req = await sendLicenseRequest(user.id, z.string().min(1).parse(campaignId), z.string().min(1).parse(submissionId), toTerms(termsSchema.parse(terms)));
    revalidatePath("/app", "layout");
    return ok({ id: req.id }, t.licensing.sent);
  });
}

export async function respondToTermsAction(requestId: string, decision: "accept" | "reject" | "counter", counter?: TermsFormInput): Promise<ActionResult> {
  return runAction(async () => {
    const user = await requireUser();
    const d = z.enum(["accept", "reject", "counter"]).parse(decision);
    await respondToTerms(user.id, z.string().min(1).parse(requestId), d, d === "counter" ? toTerms(termsSchema.parse(counter)) : undefined);
    revalidatePath("/app", "layout");
    return ok(undefined, t.licensing.responded);
  });
}

export async function updateRightsCheckAction(requestId: string, input: { category: string; status: string; note: string; evidenceRef: string }): Promise<ActionResult> {
  return runAction(async () => {
    const user = await requireUser();
    const d = z
      .object({ category: z.enum(RightsCategory), status: z.enum(RightsCheckStatus), note: z.string().max(1000), evidenceRef: z.string().max(300) })
      .parse(input);
    await updateRightsCheck(user.id, z.string().min(1).parse(requestId), d.category, d.status, d.note, d.evidenceRef);
    revalidatePath("/app", "layout");
    return ok(undefined, t.licensing.checkUpdated);
  });
}

export async function markCompensationPaidAction(requestId: string): Promise<ActionResult> {
  return runAction(async () => {
    const user = await requireUser();
    await markCompensationPaid(user.id, z.string().min(1).parse(requestId));
    revalidatePath("/app", "layout");
    return ok(undefined);
  });
}

export async function activateLicenseAction(requestId: string): Promise<ActionResult> {
  return runAction(async () => {
    const user = await requireUser();
    await activateLicense(user.id, z.string().min(1).parse(requestId));
    revalidatePath("/app", "layout");
    return ok(undefined, t.licensing.activated);
  });
}
