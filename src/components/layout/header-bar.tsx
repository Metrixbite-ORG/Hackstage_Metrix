"use client";
import { Suspense, useEffect, useRef } from "react";
import Link from "next/link";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import {
  Bell,
  Briefcase,
  Building2,
  CalendarPlus,
  ChevronDown,
  Compass,
  Newspaper,
  LayoutDashboard,
  LogOut,
  MessageSquare,
  PenSquare,
  Plus,
  Search,
  Settings,
  Sparkles,
  Store,
  User,
  UserCircle2,
  type LucideIcon,
} from "lucide-react";
import { authClient } from "@/lib/auth/client";
import { t } from "@/lib/i18n";
import { cn } from "@/lib/utils";
import { Avatar } from "@/components/ui/primitives";
import { Button } from "@/components/ui/button";
import { Dropdown, DropdownContent, DropdownItem, DropdownLabel, DropdownSeparator, DropdownTrigger } from "@/components/ui/overlays";
import { Logo } from "./logo";
import { MobileNav } from "./mobile-nav";
import { START_PATH } from "@/config/navigation";

export type HeaderUser = {
  name: string;
  email: string;
  image: string | null;
  talentSlug: string | null;
  organizations: { id: string; name: string; logoUrl: string | null }[];
  unreadNotifications: number;
  unreadMessages: number;
};

const GUEST_LINKS = [
  { href: "/explore", label: t.nav.explore },
  { href: "/talent", label: t.nav.talent },
  { href: "/marketplace", label: t.nav.marketplace },
  { href: "/opportunities", label: t.nav.opportunities },
  { href: "/pricing", label: t.nav.pricing },
];

/** The unified search: plain keywords and natural-language requests go to the same results page. */
export function SearchBox(props: { className?: string; large?: boolean; autoFocus?: boolean }) {
  return (
    <Suspense fallback={<div className={cn(props.className, props.large ? "h-14" : "h-10", "rounded-full bg-muted/70")} />}>
      <SearchBoxInner {...props} />
    </Suspense>
  );
}

function SearchBoxInner({ className, large, autoFocus }: { className?: string; large?: boolean; autoFocus?: boolean }) {
  const router = useRouter();
  const params = useSearchParams();
  const pathname = usePathname();
  const ref = useRef<HTMLInputElement>(null);
  const current = pathname === "/search" ? (params.get("q") ?? "") : "";

  useEffect(() => {
    if (large) return;
    // "/" focuses the global search (unless typing in another field).
    const onKey = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement;
      if (e.key === "/" && !["INPUT", "TEXTAREA", "SELECT"].includes(target.tagName) && !target.isContentEditable) {
        e.preventDefault();
        ref.current?.focus();
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [large]);

  return (
    <form
      role="search"
      className={cn("relative", className)}
      onSubmit={(e) => {
        e.preventDefault();
        const q = String(new FormData(e.currentTarget).get("q") ?? "").trim();
        router.push(q ? `/search?q=${encodeURIComponent(q)}` : "/search");
      }}
    >
      <Search className={cn("pointer-events-none absolute top-1/2 -translate-y-1/2 text-ink-faint", large ? "left-5 size-5" : "left-3.5 size-4")} aria-hidden />
      <input
        ref={ref}
        key={current}
        name="q"
        defaultValue={current}
        autoFocus={autoFocus}
        placeholder={t.shell.searchPlaceholder}
        aria-label={t.shell.searchShort}
        className={cn(
          "w-full rounded-full border border-line bg-muted/70 text-sm text-ink placeholder:text-ink-faint focus:border-brand-400 focus:bg-surface focus:ring-3 focus:ring-brand-100 focus:outline-none",
          large ? "h-14 pr-36 pl-13 text-base shadow-card" : "h-10 pr-10 pl-10",
        )}
      />
      {large ? (
        <Button type="submit" className="absolute top-2 right-2 h-10">
          <Sparkles /> {t.shell.searchShort}
        </Button>
      ) : (
        <Sparkles className="pointer-events-none absolute top-1/2 right-3.5 size-4 -translate-y-1/2 text-brand-400" aria-hidden />
      )}
    </form>
  );
}

function NavIconLink({ href, label, icon: Icon, badge, exact }: { href: string; label: string; icon: LucideIcon; badge?: number; exact?: boolean }) {
  const pathname = usePathname();
  const active = exact ? pathname === href : pathname === href || pathname.startsWith(`${href}/`);
  return (
    <Link
      href={href}
      aria-current={active ? "page" : undefined}
      className={cn(
        "relative flex min-w-16 flex-col items-center gap-0.5 rounded-lg px-2 py-1.5 text-[11px] font-semibold transition-colors",
        active ? "text-ink" : "text-ink-muted hover:text-ink",
      )}
    >
      <span className="relative">
        <Icon className="size-5" aria-hidden />
        {!!badge && badge > 0 && (
          <span className="absolute -top-1.5 -right-2 flex min-w-4 items-center justify-center rounded-full bg-coral-500 px-1 text-[10px] leading-4 font-bold text-white">
            {badge > 9 ? "9+" : badge}
          </span>
        )}
      </span>
      <span>{label}</span>
      {active && <span className="absolute inset-x-3 -bottom-[9px] h-0.5 rounded-full bg-ink" aria-hidden />}
    </Link>
  );
}

export function CreateMenu({ user, trigger }: { user: HeaderUser; trigger?: React.ReactNode }) {
  const artist = !!user.talentSlug;
  const firstOrg = user.organizations[0];
  return (
    <Dropdown>
      <DropdownTrigger asChild>
        {trigger ?? (
          <button type="button" className="flex min-w-16 cursor-pointer flex-col items-center gap-0.5 rounded-lg px-2 py-1.5 text-[11px] font-semibold text-ink-muted hover:text-ink">
            <span className="flex size-5 items-center justify-center rounded-md bg-brand-600 text-white">
              <Plus className="size-3.5" aria-hidden />
            </span>
            <span>{t.shell.create}</span>
          </button>
        )}
      </DropdownTrigger>
      <DropdownContent>
        <DropdownItem asChild>
          <Link href={artist ? "/app/talent/posts" : "/app/talent/activate"}>
            <PenSquare /> {t.shell.createPost}
          </Link>
        </DropdownItem>
        <DropdownItem asChild>
          <Link href={artist ? "/app/talent/services/new" : "/app/talent/activate"}>
            <Store /> {t.shell.createService}
          </Link>
        </DropdownItem>
        <DropdownItem asChild>
          <Link href="/app/opportunities/new">
            <Briefcase /> {t.shell.createGig}
          </Link>
        </DropdownItem>
        {firstOrg && (
          <DropdownItem asChild>
            <Link href={`/app/organizations/${firstOrg.id}/events`}>
              <CalendarPlus /> {t.shell.createEvent}
            </Link>
          </DropdownItem>
        )}
      </DropdownContent>
    </Dropdown>
  );
}

export function MeMenu({ user, compact }: { user: HeaderUser; compact?: boolean }) {
  const router = useRouter();
  async function logout() {
    await authClient.signOut();
    router.push("/");
    router.refresh();
  }
  return (
    <Dropdown>
      <DropdownTrigger
        className={cn("flex cursor-pointer flex-col items-center gap-0.5 rounded-lg px-2 py-1 text-[11px] font-semibold text-ink-muted hover:text-ink", compact && "py-0")}
        aria-label={t.shell.me}
      >
        <Avatar name={user.name} src={user.image} size={compact ? "sm" : "xs"} className={compact ? "" : "size-5"} />
        {!compact && (
          <span className="flex items-center gap-0.5">
            {t.shell.me} <ChevronDown className="size-3" aria-hidden />
          </span>
        )}
      </DropdownTrigger>
      <DropdownContent className="w-72">
        <div className="flex items-center gap-3 px-2.5 py-2">
          <Avatar name={user.name} src={user.image} size="md" />
          <div className="min-w-0">
            <p className="truncate text-sm font-bold text-ink">{user.name}</p>
            <p className="truncate text-xs text-ink-muted">{user.email}</p>
          </div>
        </div>
        <DropdownSeparator />
        <DropdownItem asChild>
          <Link href="/app/me">
            <UserCircle2 /> {t.shell.myHub}
          </Link>
        </DropdownItem>
        {user.talentSlug ? (
          <>
            <DropdownItem asChild>
              <Link href={`/talent/${user.talentSlug}`}>
                <User /> {t.shell.publicProfile}
              </Link>
            </DropdownItem>
            <DropdownItem asChild>
              <Link href="/app/talent">
                <LayoutDashboard /> {t.shell.artistPanel}
              </Link>
            </DropdownItem>
          </>
        ) : (
          <DropdownItem asChild>
            <Link href="/app/talent/activate" className="text-brand-700">
              <Sparkles /> {t.shell.becomeArtist}
            </Link>
          </DropdownItem>
        )}
        <DropdownSeparator />
        <DropdownLabel>{t.shell.myOrganizations}</DropdownLabel>
        {user.organizations.map((o) => (
          <DropdownItem key={o.id} asChild>
            <Link href={`/app/organizations/${o.id}`}>
              <Avatar name={o.name} src={o.logoUrl} size="xs" className="rounded-md" />
              <span className="truncate">{o.name}</span>
            </Link>
          </DropdownItem>
        ))}
        <DropdownItem asChild>
          <Link href="/app/organizations/new">
            <Building2 /> {t.nav.createOrganization}
          </Link>
        </DropdownItem>
        <DropdownSeparator />
        <DropdownItem asChild>
          <Link href="/app/settings">
            <Settings /> {t.nav.settings}
          </Link>
        </DropdownItem>
        <DropdownItem onSelect={logout}>
          <LogOut /> {t.nav.logout}
        </DropdownItem>
      </DropdownContent>
    </Dropdown>
  );
}

export function HeaderBar({ user }: { user: HeaderUser | null }) {
  return (
    <header className="sticky top-0 z-40 border-b border-line/70 bg-surface/90 backdrop-blur-md">
      <div className="mx-auto flex h-16 w-full max-w-[1240px] items-center gap-3 px-4 sm:px-6">
        <Logo href={user ? START_PATH : "/"} />
        <SearchBox className="hidden max-w-md flex-1 md:block" />
        {user ? (
          <>
            <nav className="ml-auto hidden items-end gap-0.5 lg:flex" aria-label={t.nav.mainNav}>
              <NavIconLink href="/talent" label={t.shell.discover} icon={Compass} />
              <NavIconLink href="/marketplace" label={t.shell.services} icon={Store} />
              <NavIconLink href="/opportunities" label={t.shell.opportunities} icon={Briefcase} />
              <NavIconLink href="/app/posts" label={t.shell.posts} icon={Newspaper} />
              <NavIconLink href="/app/messages" label={t.shell.messages} icon={MessageSquare} badge={user.unreadMessages} />
              <NavIconLink href="/app/notifications" label={t.shell.notifications} icon={Bell} badge={user.unreadNotifications} />
              <CreateMenu user={user} />
              <span className="mx-1 h-8 w-px self-center bg-line" aria-hidden />
              <MeMenu user={user} />
            </nav>
            {/* Mobile / tablet: compact actions; primary navigation lives in the bottom tab bar. */}
            <div className="ml-auto flex items-center gap-1 lg:hidden">
              <Link href="/search" className="flex size-10 items-center justify-center rounded-full text-ink-soft hover:bg-muted md:hidden" aria-label={t.shell.searchShort}>
                <Search className="size-5" />
              </Link>
              <Link href="/app/notifications" className="relative flex size-10 items-center justify-center rounded-full text-ink-soft hover:bg-muted" aria-label={t.shell.notifications}>
                <Bell className="size-5" />
                {user.unreadNotifications > 0 && <span className="absolute top-2 right-2 size-2 rounded-full bg-coral-500" aria-hidden />}
              </Link>
              <MeMenu user={user} compact />
            </div>
          </>
        ) : (
          <>
            <nav className="ml-auto hidden items-center gap-1 xl:flex" aria-label={t.nav.mainNav}>
              {GUEST_LINKS.map((l) => (
                <Link key={l.href} href={l.href} className="rounded-full px-3 py-2 text-sm font-semibold text-ink-muted hover:bg-muted hover:text-ink">
                  {l.label}
                </Link>
              ))}
            </nav>
            <div className="ml-auto flex items-center gap-2 xl:ml-2">
              <Link href="/search" className="flex size-10 items-center justify-center rounded-full text-ink-soft hover:bg-muted md:hidden" aria-label={t.shell.searchShort}>
                <Search className="size-5" />
              </Link>
              <Button asChild variant="ghost" size="sm" className="hidden sm:inline-flex">
                <Link href="/login">{t.nav.login}</Link>
              </Button>
              <Button asChild size="sm">
                <Link href="/register">{t.nav.register}</Link>
              </Button>
              <div className="xl:hidden">
                <MobileNav links={GUEST_LINKS} signedIn={false} />
              </div>
            </div>
          </>
        )}
      </div>
    </header>
  );
}
