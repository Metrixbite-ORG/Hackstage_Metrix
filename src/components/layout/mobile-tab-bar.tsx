"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { Compass, MessageSquare, Newspaper, Plus, UserCircle2, type LucideIcon } from "lucide-react";
import { t } from "@/lib/i18n";
import { cn } from "@/lib/utils";
import { CreateMenu, type HeaderUser } from "./header-bar";

function Tab({ href, label, icon: Icon, exact, badge }: { href: string; label: string; icon: LucideIcon; exact?: boolean; badge?: number }) {
  const pathname = usePathname();
  const active = exact ? pathname === href : pathname === href || pathname.startsWith(`${href}/`);
  return (
    <Link href={href} aria-current={active ? "page" : undefined} className={cn("relative flex flex-1 flex-col items-center gap-0.5 py-2 text-[11px] font-semibold", active ? "text-brand-700" : "text-ink-muted")}>
      <Icon className="size-5" aria-hidden />
      {label}
      {!!badge && badge > 0 && <span className="absolute top-1.5 right-1/2 mr-[-14px] size-2 rounded-full bg-coral-500" aria-hidden />}
    </Link>
  );
}

/** Primary navigation on phones for signed-in individuals. */
export function MobileTabBar({ user }: { user: HeaderUser }) {
  return (
    <nav
      aria-label={t.nav.mobileNav}
      className="fixed inset-x-0 bottom-0 z-40 flex items-stretch border-t border-line bg-surface/95 pb-[env(safe-area-inset-bottom)] backdrop-blur-md lg:hidden"
    >
      <Tab href="/talent" label={t.shell.discover} icon={Compass} />
      <Tab href="/app/posts" label={t.shell.posts} icon={Newspaper} />
      <div className="flex flex-1 items-center justify-center">
        <CreateMenu
          user={user}
          trigger={
            <button type="button" aria-label={t.shell.create} className="flex size-11 cursor-pointer items-center justify-center rounded-full bg-brand-600 text-white shadow-lift">
              <Plus className="size-5" />
            </button>
          }
        />
      </div>
      <Tab href="/app/messages" label={t.shell.messages} icon={MessageSquare} badge={user.unreadMessages} />
      <Tab href="/app/me" label={t.shell.me} icon={UserCircle2} />
    </nav>
  );
}
