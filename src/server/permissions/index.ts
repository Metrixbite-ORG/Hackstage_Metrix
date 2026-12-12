import "server-only";
import type { OrganizationRole } from "@/generated/prisma/enums";
import { db } from "@/lib/db";

/** Thrown when an authenticated user tries to touch a resource they do not control. */
export class ForbiddenError extends Error {
  constructor(message = "forbidden") {
    super(message);
    this.name = "ForbiddenError";
  }
}

export class NotFoundError extends Error {
  constructor(message = "not_found") {
    super(message);
    this.name = "NotFoundError";
  }
}

/** Org roles allowed to perform each class of operation. Owner/Admin cover everything for now. */
export const ORG_PERMISSIONS = {
  manageOrganization: ["OWNER", "ADMIN"],
  manageOpportunities: ["OWNER", "ADMIN", "RECRUITER"],
  manageApplicants: ["OWNER", "ADMIN", "RECRUITER"],
  manageEvents: ["OWNER", "ADMIN", "RECRUITER"],
  manageBookings: ["OWNER", "ADMIN", "RECRUITER", "FINANCE_MANAGER"],
  manageCampaigns: ["OWNER", "ADMIN", "CAMPAIGN_MANAGER"],
} as const satisfies Record<string, readonly OrganizationRole[]>;

export type OrgPermission = keyof typeof ORG_PERMISSIONS;

export function roleAllows(role: OrganizationRole, permission: OrgPermission): boolean {
  return (ORG_PERMISSIONS[permission] as readonly OrganizationRole[]).includes(role);
}

export async function getMembership(userId: string, organizationId: string) {
  return db.organizationMember.findUnique({
    where: { organizationId_userId: { organizationId, userId } },
  });
}

/** Server-side check for org-scoped operations. Never trust the active workspace cookie. */
export async function assertOrgPermission(userId: string, organizationId: string, permission: OrgPermission) {
  const membership = await getMembership(userId, organizationId);
  if (!membership || !roleAllows(membership.role, permission)) throw new ForbiddenError();
  return membership;
}

export async function requireTalentProfile(userId: string) {
  const profile = await db.talentProfile.findUnique({ where: { userId } });
  if (!profile) throw new ForbiddenError("talent_required");
  return profile;
}

/**
 * Who may manage an opportunity: its creator when it is personal, or org members with the
 * opportunity permission when it belongs to an organization.
 */
export async function assertCanManageOpportunity(userId: string, opportunityId: string) {
  const opportunity = await db.opportunity.findUnique({ where: { id: opportunityId } });
  if (!opportunity) throw new NotFoundError();
  if (opportunity.organizationId) {
    await assertOrgPermission(userId, opportunity.organizationId, "manageOpportunities");
  } else if (opportunity.createdById !== userId) {
    throw new ForbiddenError();
  }
  return opportunity;
}
