"use client";
import { usePathname, useSearchParams } from "next/navigation";
import { START_PATH, type NavGroup } from "@/config/navigation";
import { OrgMobileNav, OrgSidebar } from "./app-sidebar";
import { OrgSwitcher, type OrgOption } from "./workspace-switcher";
import { Logo } from "./logo";

/** Routes shared by individuals and organizations; they render in the org shell when opened with ?org=<id>. */
const SHARED = ["/app/bookings", "/app/opportunities", "/app/licenses", "/app/discover", "/app/messages"];

/**
 * Picks the shell: organization routes (or shared routes opened from an organization) get the
 * productivity sidebar; everything else gets the content-first top bar. Navigation only -
 * authorization is enforced on the server for every page and action.
 */
export function AppShell({
  header,
  tabBar,
  orgNavs,
  orgOptions,
  orgTopRight,
  children,
}: {
  header: React.ReactNode;
  tabBar: React.ReactNode;
  orgNavs: Record<string, NavGroup[]>;
  orgOptions: OrgOption[];
  orgTopRight: React.ReactNode;
  children: React.ReactNode;
}) {
  const pathname = usePathname();
  const params = useSearchParams();
  let orgId = pathname.match(/^\/app\/organizations\/([^/]+)/)?.[1] ?? null;
  if (orgId && !orgNavs[orgId]) orgId = null;
  if (!orgId) {
    const fromParam = params.get("org");
    if (fromParam && orgNavs[fromParam] && SHARED.some((p) => pathname.startsWith(p))) orgId = fromParam;
  }

  if (orgId) {
    const groups = orgNavs[orgId]!;
    const switcher = <OrgSwitcher options={orgOptions} activeId={orgId} />;
    const darkSwitcher = <OrgSwitcher options={orgOptions} activeId={orgId} dark />;
    return (
      <div className="flex min-h-dvh">
        <OrgSidebar groups={groups} switcher={darkSwitcher} />
        <div className="flex min-w-0 flex-1 flex-col">
          <header className="sticky top-0 z-30 flex h-16 items-center gap-3 border-b border-line bg-canvas/85 px-4 backdrop-blur-md sm:px-6">
            <OrgMobileNav groups={groups} switcher={switcher} />
            <div className="lg:hidden">
              <Logo href={START_PATH} />
            </div>
            <div className="ml-auto flex items-center gap-2">{orgTopRight}</div>
          </header>
          <main className="mx-auto w-full max-w-6xl flex-1 px-4 py-8 sm:px-6 lg:px-8">{children}</main>
        </div>
      </div>
    );
  }

  return (
    <div className="flex min-h-dvh flex-col">
      {header}
      <main className="mx-auto w-full max-w-[1240px] flex-1 px-4 pt-6 pb-24 sm:px-6 lg:pb-10">{children}</main>
      {tabBar}
    </div>
  );
}
