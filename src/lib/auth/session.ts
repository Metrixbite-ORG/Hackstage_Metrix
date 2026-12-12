import "server-only";
import { cache } from "react";
import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { auth } from "@/lib/auth";
import { db } from "@/lib/db";

export type CurrentUser = NonNullable<Awaited<ReturnType<typeof getCurrentUser>>>;

/** Loads the signed-in user with the relations every workspace needs. Cached per request. */
export const getCurrentUser = cache(async () => {
  const session = await auth.api.getSession({ headers: await headers() });
  if (!session) return null;
  const user = await db.user.findUnique({
    where: { id: session.user.id },
    include: {
      settings: true,
      talentProfile: { select: { id: true, slug: true, displayName: true, avatarUrl: true, isPublished: true, headline: true } },
      memberships: {
        include: { organization: { select: { id: true, slug: true, name: true, logoUrl: true, type: true } } },
        orderBy: { createdAt: "asc" },
      },
    },
  });
  if (!user || user.isSuspended) return null;
  return user;
});

/** Use in protected pages/actions. Redirects guests to login, preserving the intended path. */
export async function requireUser(nextPath?: string) {
  const user = await getCurrentUser();
  if (!user) redirect(nextPath ? `/login?next=${encodeURIComponent(nextPath)}` : "/login");
  return user;
}

export async function requireAdmin() {
  const user = await requireUser();
  if (user.role !== "ADMIN") redirect("/app");
  return user;
}
