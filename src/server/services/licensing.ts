import "server-only";
import { z } from "zod";
import type { Prisma } from "@/generated/prisma/client";
import type { RightsCategory, RightsCheckStatus } from "@/generated/prisma/enums";
import { db } from "@/lib/db";
import { UserFacingError } from "@/lib/actions";
import { t } from "@/lib/i18n";
import { ForbiddenError, NotFoundError, assertOrgPermission, getMembership, roleAllows } from "@/server/permissions";
import { runAI, userData } from "@/server/ai/run";
import { keywords, normalizeText } from "@/server/matching/text";
import { RIGHTS_CATEGORIES, canActivate, decisionNeedsNote, deriveLicenseStatus, suggestRightsChecks } from "./licensing-rules";
import { notify } from "./notifications";

// ───────────────────────── Campaigns ─────────────────────────

export const campaignDraftSchema = z.object({
  name: z.string().max(120),
  objective: z.string().max(200),
  description: z.string().max(1500),
  requiredScenes: z.array(z.string().max(80)).max(8),
  mediaTypes: z.array(z.enum(["IMAGE", "VIDEO"])).max(2),
  platforms: z.array(z.string().max(40)).max(6),
  paidAdvertising: z.boolean(),
  usageDurationMonths: z.number().int().min(1).max(60).nullable(),
  territory: z.string().max(80).nullable(),
});
export type CampaignDraft = z.infer<typeof campaignDraftSchema>;

export async function generateCampaignDraft(userId: string, brief: string) {
  return runAI({
    feature: "campaign_builder",
    userId,
    schema: campaignDraftSchema,
    system:
      "Transformi instrucțiunile unui brand într-o campanie structurată pentru conținut autentic de la evenimente. Nu inventa bugete, durate sau teritorii dacă nu sunt menționate (folosește null). Platformele doar dacă sunt menționate.",
    prompt: userData("brief", brief, 3000),
    maxTokens: 900,
    fallback: (): CampaignDraft => {
      const n = normalizeText(brief);
      const platforms = [["instagram", "Instagram"], ["tiktok", "TikTok"], ["facebook", "Facebook"], ["youtube", "YouTube"], ["site", "Website"]]
        .filter(([k]) => n.includes(k!))
        .map(([, v]) => v!);
      const months = n.match(/(\d+)\s*(luni|luna)/)?.[1];
      return {
        name: brief.split(/[.\n]/)[0]!.slice(0, 80).trim(),
        objective: /reclam|ads|platit|promovare platita/.test(n) ? "Publicitate pe social media" : "Recap autentic al evenimentului",
        description: brief.trim().slice(0, 1200),
        requiredScenes: keywords(brief, 5),
        mediaTypes: /video|clip|reel/.test(n) ? ["VIDEO", "IMAGE"] : ["IMAGE"],
        platforms,
        paidAdvertising: /reclam|ads|platit|sponsorizat/.test(n),
        usageDurationMonths: months ? Number(months) : null,
        territory: /romania/.test(n) ? "România" : null,
      };
    },
  });
}

export async function createCampaign(
  userId: string,
  organizationId: string,
  data: CampaignDraft & { eventId: string | null; budgetMinor: number | null; deadline: Date | null; brief: string | null },
) {
  await assertOrgPermission(userId, organizationId, "manageCampaigns");
  if (data.eventId) {
    const ev = await db.event.findFirst({ where: { id: data.eventId, organizationId } });
    if (!ev) throw new ForbiddenError();
  }
  return db.campaign.create({
    data: {
      organizationId,
      createdById: userId,
      eventId: data.eventId,
      name: data.name,
      objective: data.objective || null,
      description: data.description || null,
      brief: data.brief,
      requiredScenes: data.requiredScenes,
      mediaTypes: data.mediaTypes,
      platforms: data.platforms,
      paidAdvertising: data.paidAdvertising,
      usageDurationMonths: data.usageDurationMonths,
      territory: data.territory,
      budgetMinor: data.budgetMinor,
      deadline: data.deadline,
      status: "ACTIVE",
    },
  });
}

async function loadCampaignForManager(userId: string, campaignId: string) {
  const campaign = await db.campaign.findUnique({ where: { id: campaignId } });
  if (!campaign) throw new NotFoundError();
  await assertOrgPermission(userId, campaign.organizationId, "manageCampaigns");
  return campaign;
}

// ───────────────────────── Authorized content search ─────────────────────────

/** Submissions an organization may see: public ones, or ones shared with its own events. Never PRIVATE. */
export function authorizedSubmissionsWhere(organizationId: string): Prisma.ContentSubmissionWhereInput {
  return {
    OR: [{ visibility: "PUBLIC" }, { visibility: { in: ["EVENT_ORGANIZERS", "CAMPAIGNS"] }, event: { organizationId } }],
  };
}

/**
 * Campaign content finder. Matching is text-based (descriptions, tags, event names) - the UI says
 * so explicitly; no visual analysis is claimed.
 */
export async function findCampaignContent(userId: string, campaignId: string, query: string) {
  const campaign = await loadCampaignForManager(userId, campaignId);
  const words = keywords(`${query} ${campaign.requiredScenes.join(" ")}`, 10);
  const subs = await db.contentSubmission.findMany({
    where: {
      AND: [
        authorizedSubmissionsWhere(campaign.organizationId),
        campaign.eventId ? { eventId: campaign.eventId } : {},
        campaign.mediaTypes.length ? { mediaAsset: { type: { in: campaign.mediaTypes as ("IMAGE" | "VIDEO")[] } } } : {},
      ],
    },
    include: { mediaAsset: true, event: { select: { name: true } }, contributor: { select: { name: true } } },
    take: 200,
    orderBy: { createdAt: "desc" },
  });
  const scored = subs.map((s) => {
    const text = normalizeText(`${s.description ?? ""} ${s.mediaAsset.tags.join(" ")} ${s.mediaAsset.title ?? ""} ${s.event.name}`);
    const hits = words.filter((w) => text.includes(w));
    const score = words.length ? Math.round((hits.length / words.length) * 80) + (s.openToLicensing ? 15 : 0) : s.openToLicensing ? 60 : 40;
    return { submission: s, score: Math.min(95, Math.max(5, score)), hits, flags: suggestRightsChecks(s.mediaAsset) };
  });
  return scored.sort((a, b) => b.score - a.score).slice(0, 24);
}

export async function toggleCandidate(userId: string, campaignId: string, submissionId: string) {
  const campaign = await loadCampaignForManager(userId, campaignId);
  const sub = await db.contentSubmission.findFirst({ where: { AND: [{ id: submissionId }, authorizedSubmissionsWhere(campaign.organizationId)] } });
  if (!sub) throw new NotFoundError();
  const key = { campaignId_submissionId: { campaignId, submissionId } };
  const existing = await db.campaignCandidate.findUnique({ where: key });
  if (existing) await db.campaignCandidate.delete({ where: key });
  else await db.campaignCandidate.create({ data: { campaignId, submissionId } });
  return !existing;
}

// ───────────────────────── License requests ─────────────────────────

export type TermsInput = {
  intendedUsage: string;
  platforms: string[];
  paidAdvertising: boolean;
  territory: string;
  startDate: Date;
  endDate: Date;
  editingAllowed: boolean;
  attribution: string | null;
  compensationMinor: number;
  additionalTerms: string | null;
};

function assertTermsValid(terms: TermsInput) {
  if (terms.endDate <= terms.startDate) throw new UserFacingError(t.licensing.invalidDates);
  if (!Number.isInteger(terms.compensationMinor) || terms.compensationMinor < 0) throw new UserFacingError(t.validation.positiveNumber);
}

async function recompute(requestId: string) {
  const r = await db.licenseRequest.findUniqueOrThrow({
    where: { id: requestId },
    include: { rightsChecks: true, terms: { where: { status: "ACCEPTED" }, take: 1 } },
  });
  const status = deriveLicenseStatus({
    requestStatus: r.status,
    checks: r.rightsChecks,
    compensationStatus: r.compensationStatus,
    activatedAt: r.activatedAt,
    endDate: r.terms[0]?.endDate ?? null,
    revoked: r.licenseStatus === "REVOKED",
  });
  if (status !== r.licenseStatus) await db.licenseRequest.update({ where: { id: requestId }, data: { licenseStatus: status } });
  return status;
}

export async function sendLicenseRequest(userId: string, campaignId: string, submissionId: string, terms: TermsInput) {
  const campaign = await loadCampaignForManager(userId, campaignId);
  assertTermsValid(terms);
  const sub = await db.contentSubmission.findFirst({
    where: { AND: [{ id: submissionId }, authorizedSubmissionsWhere(campaign.organizationId)] },
    include: { mediaAsset: true },
  });
  if (!sub) throw new NotFoundError();
  // Respect the contributor's choice: only content opted in to licensing can receive requests.
  if (!sub.openToLicensing) throw new UserFacingError(t.licensing.notOpen);
  const exists = await db.licenseRequest.findUnique({ where: { campaignId_submissionId: { campaignId, submissionId } } });
  if (exists) throw new UserFacingError(t.licensing.alreadyRequested);
  const suggested = suggestRightsChecks(sub.mediaAsset);
  const request = await db.licenseRequest.create({
    data: {
      campaignId,
      organizationId: campaign.organizationId,
      submissionId,
      recipientId: sub.contributorId,
      compensationStatus: terms.compensationMinor > 0 ? "PENDING" : "NOT_REQUIRED",
      terms: { create: { version: 1, proposedById: userId, proposedBySide: "ORGANIZATION", ...terms, currency: "RON" } },
      rightsChecks: {
        create: RIGHTS_CATEGORIES.map((category) => ({ category, status: suggested.includes(category) ? ("REVIEW_REQUIRED" as const) : ("NOT_ASSESSED" as const) })),
      },
    },
  });
  await notify(sub.contributorId, {
    type: "license.requested",
    title: t.licensing.notifyRequest,
    body: campaign.name,
    link: `/app/licenses/${request.id}`,
    dedupeKey: `license.requested:${request.id}`,
  });
  return request;
}

export type LicenseRole = "creator" | "organization";

export async function licenseRole(userId: string, request: { recipientId: string; organizationId: string }): Promise<LicenseRole | null> {
  if (request.recipientId === userId) return "creator";
  const m = await getMembership(userId, request.organizationId);
  return m && roleAllows(m.role, "manageCampaigns") ? "organization" : null;
}

async function loadRequest(userId: string, requestId: string) {
  const request = await db.licenseRequest.findUnique({
    where: { id: requestId },
    include: { terms: { orderBy: { version: "desc" } }, campaign: { select: { name: true, createdById: true } } },
  });
  if (!request) throw new NotFoundError();
  const role = await licenseRole(userId, request);
  if (!role) throw new NotFoundError();
  return { request, role };
}

/** Accept / reject / counter-propose. Each side may only answer the other side's latest proposal. */
export async function respondToTerms(userId: string, requestId: string, decision: "accept" | "reject" | "counter", counter?: TermsInput) {
  const { request, role } = await loadRequest(userId, requestId);
  const latest = request.terms[0];
  if (!latest || latest.status !== "PROPOSED") throw new UserFacingError(t.common.forbidden);
  const waitingOn: LicenseRole = latest.proposedBySide === "ORGANIZATION" ? "creator" : "organization";
  if (role !== waitingOn) throw new ForbiddenError();

  if (decision === "accept") {
    await db.$transaction([
      // Conditional update keeps acceptance idempotent; accepted versions are never edited again.
      db.licenseTermsVersion.updateMany({ where: { id: latest.id, status: "PROPOSED" }, data: { status: "ACCEPTED" } }),
      db.licenseRequest.update({
        where: { id: request.id },
        data: { status: "ACCEPTED", compensationStatus: latest.compensationMinor > 0 ? "PENDING" : "NOT_REQUIRED" },
      }),
    ]);
  } else if (decision === "reject") {
    await db.$transaction([
      db.licenseTermsVersion.update({ where: { id: latest.id }, data: { status: "REJECTED" } }),
      db.licenseRequest.update({ where: { id: request.id }, data: { status: "REJECTED" } }),
    ]);
  } else {
    if (!counter) throw new UserFacingError(t.validation.invalid);
    assertTermsValid(counter);
    await db.$transaction([
      db.licenseTermsVersion.update({ where: { id: latest.id }, data: { status: "SUPERSEDED" } }),
      db.licenseTermsVersion.create({
        data: { requestId: request.id, version: latest.version + 1, proposedById: userId, proposedBySide: role === "creator" ? "CREATOR" : "ORGANIZATION", ...counter, currency: "RON" },
      }),
      db.licenseRequest.update({ where: { id: request.id }, data: { status: role === "creator" ? "COUNTER_PROPOSED" : "AWAITING_CREATOR" } }),
    ]);
  }
  await recompute(request.id);
  const target = role === "creator" ? request.campaign.createdById : request.recipientId;
  await notify(target, {
    type: "license.updated",
    title: `${t.licensing.notifyUpdate}: ${t.licensing.decisions[decision]}`,
    body: request.campaign.name,
    link: `/app/licenses/${request.id}`,
  });
}

/** Manual rights review by an authorized organization member. AI never sets verification states. */
export async function updateRightsCheck(userId: string, requestId: string, category: RightsCategory, status: RightsCheckStatus, note: string | null, evidenceRef: string | null) {
  const { request, role } = await loadRequest(userId, requestId);
  if (role !== "organization") throw new ForbiddenError();
  if (request.licenseStatus === "ACTIVE") throw new UserFacingError(t.licensing.alreadyActive);
  if (decisionNeedsNote(status) && !note?.trim() && !evidenceRef?.trim()) throw new UserFacingError(t.licensing.noteRequired);
  await db.rightsCheck.update({
    where: { requestId_category: { requestId, category } },
    data: { status, note: note?.trim() || null, evidenceRef: evidenceRef?.trim() || null, reviewedById: userId, reviewedAt: new Date() },
  });
  return recompute(requestId);
}

export async function markCompensationPaid(userId: string, requestId: string) {
  const { request, role } = await loadRequest(userId, requestId);
  if (role !== "organization") throw new ForbiddenError();
  if (request.status !== "ACCEPTED" || request.compensationStatus !== "PENDING") throw new UserFacingError(t.common.forbidden);
  await db.licenseRequest.update({ where: { id: requestId }, data: { compensationStatus: "PAID_SIMULATED" } });
  await notify(request.recipientId, { type: "license.compensation", title: t.licensing.notifyPaid, body: request.campaign.name, link: `/app/licenses/${requestId}` });
  return recompute(requestId);
}

export async function activateLicense(userId: string, requestId: string) {
  const { request, role } = await loadRequest(userId, requestId);
  if (role !== "organization") throw new ForbiddenError();
  const checks = await db.rightsCheck.findMany({ where: { requestId } });
  const accepted = request.terms.find((v) => v.status === "ACCEPTED");
  const verdict = canActivate({
    requestStatus: request.status,
    checks,
    compensationStatus: request.compensationStatus,
    activatedAt: null,
    endDate: accepted?.endDate ?? null,
  });
  if (!verdict.ok) throw new UserFacingError(`${t.licensing.cannotActivate} ${verdict.reasons.map((r) => t.licensing.blockers[r]).join(", ")}.`);
  await db.licenseRequest.updateMany({ where: { id: requestId, activatedAt: null }, data: { activatedAt: new Date(), licenseStatus: "ACTIVE" } });
  await notify(request.recipientId, { type: "license.active", title: t.licensing.notifyActive, body: request.campaign.name, link: `/app/licenses/${requestId}` });
}
