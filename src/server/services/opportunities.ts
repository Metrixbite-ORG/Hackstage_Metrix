import "server-only";
import type { ApplicationStatus, BudgetType, OpportunityStatus, OpportunityType, WorkMode } from "@/generated/prisma/enums";
import { db } from "@/lib/db";
import { UserFacingError } from "@/lib/actions";
import { labels, t } from "@/lib/i18n";
import { ForbiddenError, NotFoundError, assertCanManageOpportunity, assertOrgPermission, getMembership, requireTalentProfile } from "@/server/permissions";
import { checkCanApply, publisherCanSet, talentCanWithdraw } from "./application-rules";
import { notify } from "./notifications";

export type OpportunityInput = {
  organizationId: string | null;
  eventId: string | null;
  title: string;
  description: string;
  type: OpportunityType;
  workMode: WorkMode;
  city: string | null;
  startDate: Date | null;
  endDate: Date | null;
  durationText: string | null;
  recurrence: string | null;
  artistsNeeded: number;
  applicationDeadline: Date | null;
  budgetType: BudgetType;
  budgetMinMinor: number | null;
  budgetMaxMinor: number | null;
  requirements: string | null;
  applicationInstructions: string | null;
  categoryIds: string[];
  skillIds: string[];
  status: OpportunityStatus;
};

export async function saveOpportunity(userId: string, id: string | null, input: OpportunityInput) {
  if (input.organizationId) await assertOrgPermission(userId, input.organizationId, "manageOpportunities");
  if (id) {
    const existing = await assertCanManageOpportunity(userId, id);
    // Moving an opportunity between publishers is not allowed.
    if (existing.organizationId !== input.organizationId) throw new ForbiddenError();
  }
  if (input.eventId) {
    const event = await db.event.findUnique({ where: { id: input.eventId } });
    const sameOwner = event && (input.organizationId ? event.organizationId === input.organizationId : event.createdById === userId && !event.organizationId);
    if (!sameOwner) throw new ForbiddenError();
  }
  // Unpaid opportunities never carry amounts, so they can't be mistaken for paid ones.
  const unpaid = input.budgetType === "UNPAID" || input.budgetType === "UNDISCLOSED";
  const [categories, skills] = await Promise.all([
    db.category.findMany({ where: { id: { in: input.categoryIds } }, select: { id: true } }),
    db.skill.findMany({ where: { id: { in: input.skillIds } }, select: { id: true } }),
  ]);
  const data = {
    organizationId: input.organizationId,
    eventId: input.eventId,
    title: input.title,
    description: input.description,
    type: input.type,
    workMode: input.workMode,
    city: input.city,
    startDate: input.startDate,
    endDate: input.endDate,
    durationText: input.durationText,
    recurrence: input.recurrence,
    artistsNeeded: input.artistsNeeded,
    applicationDeadline: input.applicationDeadline,
    budgetType: input.budgetType,
    budgetMinMinor: unpaid ? null : input.budgetMinMinor,
    budgetMaxMinor: unpaid ? null : input.budgetMaxMinor,
    currency: "RON",
    requirements: input.requirements,
    applicationInstructions: input.applicationInstructions,
    status: input.status,
  };
  return db.$transaction(async (tx) => {
    const opp = id
      ? await tx.opportunity.update({ where: { id }, data })
      : await tx.opportunity.create({ data: { ...data, createdById: userId } });
    await tx.opportunityCategory.deleteMany({ where: { opportunityId: opp.id } });
    await tx.opportunitySkill.deleteMany({ where: { opportunityId: opp.id } });
    if (categories.length) await tx.opportunityCategory.createMany({ data: categories.map((c) => ({ opportunityId: opp.id, categoryId: c.id })) });
    if (skills.length) await tx.opportunitySkill.createMany({ data: skills.map((s) => ({ opportunityId: opp.id, skillId: s.id })) });
    return opp;
  });
}

const OPP_TRANSITIONS: Record<OpportunityStatus, OpportunityStatus[]> = {
  DRAFT: ["PUBLISHED", "CANCELLED"],
  PUBLISHED: ["PAUSED", "CLOSED", "CANCELLED", "COMPLETED"],
  PAUSED: ["PUBLISHED", "CLOSED", "CANCELLED"],
  CLOSED: ["PUBLISHED", "COMPLETED"],
  CANCELLED: [],
  COMPLETED: [],
};

export async function changeOpportunityStatus(userId: string, id: string, to: OpportunityStatus) {
  const opp = await assertCanManageOpportunity(userId, id);
  if (!OPP_TRANSITIONS[opp.status].includes(to)) throw new UserFacingError(t.common.forbidden);
  return db.opportunity.update({ where: { id }, data: { status: to } });
}

async function isOwnOpportunity(userId: string, opp: { createdById: string; organizationId: string | null }) {
  if (opp.createdById === userId) return true;
  if (opp.organizationId) return !!(await getMembership(userId, opp.organizationId));
  return false;
}

export async function applyToOpportunity(
  userId: string,
  input: { opportunityId: string; message: string; proposedPriceMinor: number | null; notes: string | null; mediaIds: string[] },
) {
  const talent = await requireTalentProfile(userId);
  const opp = await db.opportunity.findUnique({ where: { id: input.opportunityId } });
  if (!opp) throw new NotFoundError();
  const existing = await db.application.findUnique({
    where: { opportunityId_talentProfileId: { opportunityId: opp.id, talentProfileId: talent.id } },
  });
  const check = checkCanApply({
    opportunityStatus: opp.status,
    deadline: opp.applicationDeadline,
    isOwnOpportunity: await isOwnOpportunity(userId, opp),
    existingStatus: existing?.status ?? null,
  });
  if (!check.ok) {
    throw new UserFacingError(
      check.reason === "closed" ? t.opportunities.closed : check.reason === "own" ? t.opportunities.ownOpportunity : t.opportunities.alreadyApplied,
    );
  }
  const media = await db.mediaAsset.findMany({ where: { id: { in: input.mediaIds.slice(0, 6) }, ownerId: userId }, select: { id: true } });
  const fields = {
    message: input.message,
    proposedPriceMinor: input.proposedPriceMinor,
    notes: input.notes,
    status: "SUBMITTED" as const,
    submittedAt: new Date(),
  };
  const application = await db.$transaction(async (tx) => {
    const app = check.revive
      ? await tx.application.update({ where: { id: existing!.id }, data: fields })
      : await tx.application.create({ data: { ...fields, opportunityId: opp.id, talentProfileId: talent.id } });
    await tx.applicationPortfolioItem.deleteMany({ where: { applicationId: app.id } });
    if (media.length) await tx.applicationPortfolioItem.createMany({ data: media.map((m) => ({ applicationId: app.id, mediaAssetId: m.id })) });
    return app;
  });
  await notify(opp.createdById, {
    type: "application.new",
    title: `Aplicare nouă: ${opp.title}`,
    body: `${talent.displayName} a aplicat.`,
    link: `/app/opportunities/${opp.id}/applicants`,
    dedupeKey: `application.new:${application.id}:${application.submittedAt.getTime()}`,
  });
  return application;
}

export async function withdrawApplication(userId: string, applicationId: string) {
  const talent = await requireTalentProfile(userId);
  const app = await db.application.findFirst({ where: { id: applicationId, talentProfileId: talent.id } });
  if (!app) throw new NotFoundError();
  if (!talentCanWithdraw(app.status)) throw new UserFacingError(t.common.forbidden);
  return db.application.update({ where: { id: app.id }, data: { status: "WITHDRAWN" } });
}

export async function setApplicationStatus(userId: string, applicationId: string, to: ApplicationStatus) {
  const app = await db.application.findUnique({
    where: { id: applicationId },
    include: { opportunity: true, talentProfile: { select: { userId: true } } },
  });
  if (!app) throw new NotFoundError();
  await assertCanManageOpportunity(userId, app.opportunityId);
  if (!publisherCanSet(app.status, to)) throw new UserFacingError(t.common.forbidden);
  const updated = await db.application.update({ where: { id: app.id }, data: { status: to } });
  await notify(app.talentProfile.userId, {
    type: "application.status",
    title: `Aplicarea ta: ${labels.applicationStatus[to]}`,
    body: app.opportunity.title,
    link: "/app/talent/applications",
    dedupeKey: `application.status:${app.id}:${to}`,
  });
  return updated;
}

export async function toggleSavedApplicant(userId: string, applicationId: string) {
  const app = await db.application.findUnique({ where: { id: applicationId } });
  if (!app) throw new NotFoundError();
  await assertCanManageOpportunity(userId, app.opportunityId);
  return db.application.update({ where: { id: app.id }, data: { isSaved: !app.isSaved } });
}
