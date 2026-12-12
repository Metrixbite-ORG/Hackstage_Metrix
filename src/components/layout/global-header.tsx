import "server-only";
import { cache } from "react";
import { getCurrentUser } from "@/lib/auth/session";
import { db } from "@/lib/db";
import { unreadConversationCount } from "@/server/services/messaging";
import { HeaderBar, type HeaderUser } from "./header-bar";
import { MobileTabBar } from "./mobile-tab-bar";

/** Header data for the signed-in user (cached per request; shared by header and tab bar). */
export const getHeaderUser = cache(async (): Promise<HeaderUser | null> => {
  const user = await getCurrentUser();
  if (!user) return null;
  const [notifications, messages] = await Promise.all([
    db.notification.count({ where: { userId: user.id, readAt: null } }),
    unreadConversationCount(user.id),
  ]);
  return {
    name: user.name,
    email: user.email,
    image: user.talentProfile?.avatarUrl ?? user.image,
    talentSlug: user.talentProfile?.slug ?? null,
    organizations: user.memberships.map((m) => ({ id: m.organizationId, name: m.organization.name, logoUrl: m.organization.logoUrl })),
    unreadNotifications: notifications,
    unreadMessages: messages,
  };
});

/** Shared top bar for public pages and the individual app (signed in or out). */
export async function GlobalHeader() {
  return <HeaderBar user={await getHeaderUser()} />;
}

export async function GlobalTabBar() {
  const user = await getHeaderUser();
  return user ? <MobileTabBar user={user} /> : null;
}
