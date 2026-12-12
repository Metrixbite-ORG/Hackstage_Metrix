"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { TALENT_SUBNAV } from "@/config/navigation";
import { t } from "@/lib/i18n";
import { cn } from "@/lib/utils";
import { NAV_ICONS } from "@/components/layout/app-sidebar";

/** Artist tools navigation: a slim rail on desktop, scrollable tabs on mobile - inside the normal top-bar shell. */
export function TalentSubnav() {
  const pathname = usePathname();
  const isActive = (href: string, exact?: boolean) => (exact ? pathname === href : pathname === href || pathname.startsWith(`${href}/`));
  return (
    <>
      <nav aria-label={t.shell.artistArea} className="-mx-4 mb-6 flex gap-1 overflow-x-auto border-b border-line px-4 pb-2 lg:hidden">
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
      <nav aria-label={t.shell.artistArea} className="sticky top-24 hidden w-56 shrink-0 self-start lg:block">
        <p className="px-3 pb-2 text-[11px] font-bold tracking-wider text-ink-faint uppercase">{t.shell.artistArea}</p>
        <div className="flex flex-col gap-0.5">
          {TALENT_SUBNAV.map((item) => {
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
                  item.icon === "sparkles" && !active && "text-brand-700",
                )}
              >
                <Icon aria-hidden /> {item.label}
              </Link>
            );
          })}
        </div>
      </nav>
    </>
  );
}
