"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { ExternalLink } from "lucide-react";
import { TALENT_SUBNAV, TALENT_SUBNAV_GROUPS } from "@/config/navigation";
import { t } from "@/lib/i18n";
import { cn } from "@/lib/utils";
import { Avatar } from "@/components/ui/primitives";
import { NAV_ICONS } from "@/components/layout/app-sidebar";

export type SubnavIdentity = { displayName: string; avatarUrl: string | null; slug: string; isPublished: boolean; headline: string | null };

/** Artist tools navigation: an identity card + grouped rail on desktop, scrollable tabs on mobile - inside the normal top-bar shell. */
export function TalentSubnav({ identity }: { identity: SubnavIdentity }) {
  const pathname = usePathname();
  const isActive = (href: string, exact?: boolean) => (exact ? pathname === href : pathname === href || pathname.startsWith(`${href}/`));
  return (
    <>
      <div className="mb-6 lg:hidden">
        <div className="mb-3 flex items-center gap-3 rounded-card border border-brand-100 bg-gradient-to-r from-brand-50 to-surface p-3">
          <Avatar src={identity.avatarUrl} name={identity.displayName} size="sm" />
          <div className="min-w-0 flex-1">
            <p className="text-[11px] font-bold tracking-wider text-brand-700 uppercase">{t.shell.artistArea}</p>
            <p className="truncate text-sm font-bold">{identity.displayName}</p>
          </div>
          <Link href={`/talent/${identity.slug}`} className="text-xs font-semibold text-brand-700" aria-label={t.shell.publicProfile}>
            <ExternalLink className="size-4" />
          </Link>
        </div>
        <nav aria-label={t.shell.artistArea} className="-mx-4 flex gap-1 overflow-x-auto border-b border-line px-4 pb-2">
          {TALENT_SUBNAV.map((item) => {
            const Icon = NAV_ICONS[item.icon];
            const active = isActive(item.href, item.exact);
            return (
              <Link
                key={item.href}
                href={item.href}
                aria-current={active ? "page" : undefined}
                className={cn(
                  "flex shrink-0 items-center gap-1.5 rounded-full px-3 py-1.5 text-sm font-semibold",
                  active ? "bg-ink text-white" : "text-ink-muted hover:bg-muted",
                  item.icon === "sparkles" && !active && "text-brand-700",
                )}
              >
                <Icon className="size-4" aria-hidden /> {item.label}
              </Link>
            );
          })}
        </nav>
      </div>
      <aside className="sticky top-24 hidden max-h-[calc(100dvh-7rem)] w-60 shrink-0 self-start overflow-y-auto lg:block">
        <div className="mb-4 overflow-hidden rounded-card border border-brand-100 bg-surface">
          <div className="h-10 bg-gradient-to-r from-brand-600 via-brand-500 to-coral-500" />
          <div className="-mt-5 px-4 pb-4">
            <Avatar src={identity.avatarUrl} name={identity.displayName} size="md" className="ring-4 ring-surface" />
            <p className="mt-2 truncate font-extrabold">{identity.displayName}</p>
            {identity.headline && <p className="line-clamp-2 text-xs text-ink-muted">{identity.headline}</p>}
            <div className="mt-2 flex items-center justify-between gap-2">
              <span
                className={cn(
                  "inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[11px] font-bold whitespace-nowrap",
                  identity.isPublished ? "bg-success-50 text-success-600" : "bg-warning-50 text-warning-600",
                )}
              >
                <span className={cn("size-1.5 rounded-full", identity.isPublished ? "bg-success-600" : "bg-warning-600")} aria-hidden />
                {identity.isPublished ? t.artistPanel.published : t.artistPanel.draft}
              </span>
              <Link
                href={`/talent/${identity.slug}`}
                title={t.shell.publicProfile}
                aria-label={t.shell.publicProfile}
                className="inline-flex size-7 items-center justify-center rounded-full text-brand-700 hover:bg-brand-50"
              >
                <ExternalLink className="size-3.5" />
              </Link>
            </div>
          </div>
        </div>
        <nav aria-label={t.shell.artistArea} className="flex flex-col gap-4">
          {TALENT_SUBNAV_GROUPS.map((g, i) => (
            <div key={i} className="flex flex-col gap-0.5">
              {g.title && <p className="px-3 pb-1 text-[11px] font-bold tracking-wider text-ink-faint uppercase">{g.title}</p>}
              {g.items.map((item) => {
                const Icon = NAV_ICONS[item.icon];
                const active = isActive(item.href, item.exact);
                return (
                  <Link
                    key={item.href}
                    href={item.href}
                    aria-current={active ? "page" : undefined}
                    className={cn(
                      "flex items-center gap-3 rounded-xl px-3 py-2 text-sm font-semibold transition-colors [&_svg]:size-[18px]",
                      active ? "bg-brand-50 text-brand-700" : "text-ink-muted hover:bg-muted hover:text-ink",
                      item.icon === "sparkles" && !active && "bg-gradient-to-r from-brand-50/70 to-transparent text-brand-700",
                    )}
                  >
                    <Icon aria-hidden /> {item.label}
                  </Link>
                );
              })}
            </div>
          ))}
        </nav>
      </aside>
    </>
  );
}
