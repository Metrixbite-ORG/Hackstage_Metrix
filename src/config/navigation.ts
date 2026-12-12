import { t } from "@/lib/i18n";

/** Icon names are resolved to lucide components in the client sidebar. */
export type NavIcon =
  | "home"
  | "compass"
  | "heart"
  | "briefcase"
  | "calendar-check"
  | "settings"
  | "user"
  | "images"
  | "pen-square"
  | "store"
  | "target"
  | "send"
  | "sparkles"
  | "search"
  | "calendar"
  | "users"
  | "building"
  | "layout-dashboard"
  | "shield"
  | "message"
  | "camera"
  | "scale"
  | "megaphone";

export type NavItem = { href: string; label: string; icon: NavIcon; exact?: boolean };
/** Where signed-in users start (login, logo, „Înapoi la RISE”): Descoperă. The feed lives at /app/posts. */
export const START_PATH = "/talent";

export type NavGroup = { title?: string; items: NavItem[] };

/** Organization workspace sidebar (the productivity view). */
export function orgNavigation(organizationId: string, isAdmin: boolean): NavGroup[] {
  const base = `/app/organizations/${organizationId}`;
  const bottom: NavItem[] = [
    { href: "/app/posts", label: t.shell.posts, icon: "pen-square" },
    { href: "/app/messages", label: t.nav.messages, icon: "message" },
    { href: "/app/settings", label: t.nav.settings, icon: "settings" },
  ];
  if (isAdmin) bottom.push({ href: "/admin", label: t.nav.admin, icon: "shield" });
  return [
    {
      items: [
        { href: base, label: t.nav.overview, icon: "layout-dashboard", exact: true },
        { href: `/app/discover?org=${organizationId}`, label: t.nav.discover, icon: "search" },
        { href: `${base}/opportunities`, label: t.nav.opportunities, icon: "briefcase" },
        { href: `${base}/events`, label: t.nav.events, icon: "calendar" },
        { href: `${base}/bookings`, label: t.nav.bookings, icon: "calendar-check" },
        { href: `${base}/campaigns`, label: t.nav.campaigns, icon: "megaphone" },
        { href: `${base}/licenses`, label: t.nav.licenses, icon: "scale" },
        { href: `${base}/team`, label: t.nav.team, icon: "users" },
      ],
    },
    { items: bottom },
  ];
}

/** Artist area sub-navigation (rendered inside the individual top-bar shell). */
export const TALENT_SUBNAV: NavItem[] = [
  { href: "/app/talent", label: t.nav.overview, icon: "layout-dashboard", exact: true },
  { href: "/app/talent/profile", label: t.nav.profile, icon: "user" },
  { href: "/app/talent/portfolio", label: t.nav.portfolio, icon: "images" },
  { href: "/app/talent/posts", label: t.nav.posts, icon: "pen-square" },
  { href: "/app/talent/services", label: t.nav.services, icon: "store" },
  { href: "/app/talent/opportunities", label: t.nav.gigFinder, icon: "target" },
  { href: "/app/talent/applications", label: t.nav.applications, icon: "send" },
  { href: "/app/talent/bookings", label: t.nav.bookings, icon: "calendar-check" },
  { href: "/app/talent/availability", label: t.nav.availability, icon: "calendar" },
  { href: "/app/talent/ai-studio", label: t.nav.aiStudio, icon: "sparkles" },
];
