"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { db } from "@/lib/db";
import { requireUser } from "@/lib/auth/session";
import { runAction, ok, UserFacingError, type ActionResult } from "@/lib/actions";
import { t } from "@/lib/i18n";
import { OrganizationRole } from "@/generated/prisma/enums";
import { assertOrgPermission, NotFoundError } from "@/server/permissions";
import { notify } from "@/server/services/notifications";

/** Adds an existing RISE account to the organization. Only owners/admins manage the team. */
export async function addTeamMember(organizationId: string, input: { email: string; role: string }): Promise<ActionResult> {
  return runAction(async () => {
    const user = await requireUser();
    await assertOrgPermission(user.id, organizationId, "manageOrganization");
    const d = z.object({ email: z.email(t.validation.email), role: z.enum(OrganizationRole) }).parse(input);
    if (d.role === "OWNER") throw new UserFacingError(t.organizations.ownerNotAssignable);
    const member = await db.user.findUnique({ where: { email: d.email.toLowerCase() }, select: { id: true, isSuspended: true } });
    if (!member || member.isSuspended) throw new UserFacingError(t.organizations.userNotFound);
    const exists = await db.organizationMember.findUnique({ where: { organizationId_userId: { organizationId, userId: member.id } } });
    if (exists) throw new UserFacingError(t.organizations.alreadyMember);
    const org = await db.organization.findUniqueOrThrow({ where: { id: organizationId }, select: { name: true } });
    await db.organizationMember.create({ data: { organizationId, userId: member.id, role: d.role } });
    await notify(member.id, { type: "org.member_added", title: `${t.organizations.addedNotify} ${org.name}`, link: `/app/organizations/${organizationId}` });
    revalidatePath(`/app/organizations/${organizationId}/team`);
    return ok(undefined, t.organizations.memberAdded);
  });
}

export async function removeTeamMember(organizationId: string, memberId: string): Promise<ActionResult> {
  return runAction(async () => {
    const user = await requireUser();
    await assertOrgPermission(user.id, organizationId, "manageOrganization");
    const m = await db.organizationMember.findFirst({ where: { id: z.string().min(1).parse(memberId), organizationId } });
    if (!m) throw new NotFoundError();
    if (m.role === "OWNER") {
      const owners = await db.organizationMember.count({ where: { organizationId, role: "OWNER" } });
      if (owners <= 1) throw new UserFacingError(t.organizations.lastOwner);
    }
    await db.organizationMember.delete({ where: { id: m.id } });
    revalidatePath(`/app/organizations/${organizationId}/team`);
    return ok(undefined);
  });
}
