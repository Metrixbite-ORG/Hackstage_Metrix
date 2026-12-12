import { requireUser } from "@/lib/auth/session";
import { orgNavigation } from "@/config/navigation";
import { labels } from "@/lib/i18n";
import { AppShell } from "@/components/layout/app-shell";
import { GlobalHeader, GlobalTabBar, getHeaderUser } from "@/components/layout/global-header";
import { MeMenu } from "@/components/layout/header-bar";
import { NotificationBell } from "@/components/layout/notification-bell";
import { AssistantWidget } from "@/features/ai/assistant-widget";

export const dynamic = "force-dynamic";

/**
 * One platform, two shells: individuals (fans and artists) get the content-first top bar;
 * organization routes get the productivity sidebar (chosen client-side by AppShell).
 */
export default async function AppLayout({ children }: { children: React.ReactNode }) {
  const user = await requireUser("/app");
  const headerUser = (await getHeaderUser())!;
  const isAdmin = user.role === "ADMIN";
  const orgNavs = Object.fromEntries(user.memberships.map((m) => [m.organizationId, orgNavigation(m.organizationId, isAdmin)]));
  const orgOptions = user.memberships.map((m) => ({
    id: m.organizationId,
    name: m.organization.name,
    roleLabel: labels.organizationRole[m.role],
    logoUrl: m.organization.logoUrl,
  }));

  return (
    <>
      <AppShell
        header={<GlobalHeader />}
        tabBar={<GlobalTabBar />}
        orgNavs={orgNavs}
        orgOptions={orgOptions}
        orgTopRight={
          <>
            <NotificationBell count={headerUser.unreadNotifications} />
            <MeMenu user={headerUser} compact />
          </>
        }
      >
        {children}
      </AppShell>
      <AssistantWidget />
    </>
  );
}
