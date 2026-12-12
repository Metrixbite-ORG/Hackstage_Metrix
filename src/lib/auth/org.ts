import "server-only";
import { notFound } from "next/navigation";
import { db } from "@/lib/db";
import { requireUser } from "./session";

/** For org workspace pages: membership is verified server-side; non-members get a 404. */
export async function requireOrgMember(organizationId: string) {
  const user = await requireUser(`/app/organizations/${organizationId}`);
  const membership = user.memberships.find((m) => m.organizationId === organizationId);
  if (!membership) notFound();
  const organization = await db.organization.findUniqueOrThrow({ where: { id: organizationId } });
  return { user, membership, organization };
}
