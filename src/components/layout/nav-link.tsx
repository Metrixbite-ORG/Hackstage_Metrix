"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { cn } from "@/lib/utils";

export function NavLink({
  href,
  children,
  variant = "top",
  exact,
  onNavigate,
}: {
  href: string;
  children: React.ReactNode;
  variant?: "top" | "side";
  exact?: boolean;
  onNavigate?: () => void;
}) {
  const pathname = usePathname();
  const path = href.split("?")[0]!;
  const active = exact ? pathname === path : pathname === path || pathname.startsWith(`${path}/`);
  return (
    <Link
      href={href}
      onClick={onNavigate}
      aria-current={active ? "page" : undefined}
      className={cn(
        variant === "top"
          ? "rounded-full px-3.5 py-2 text-sm font-semibold transition-colors"
          : "flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-semibold transition-colors [&_svg]:size-[18px]",
        active ? (variant === "top" ? "bg-ink text-white" : "bg-brand-50 text-brand-700") : "text-ink-muted hover:bg-muted hover:text-ink",
      )}
    >
      {children}
    </Link>
  );
}
