import Link from "next/link";
import { cn } from "@/lib/utils";

export function Logo({ className, inverted, href = "/" }: { className?: string; inverted?: boolean; href?: string }) {
  return (
    <Link href={href} className={cn("group inline-flex items-center gap-2", className)} aria-label="RISE">
      <span
        className={cn(
          "relative flex size-8 items-center justify-center rounded-[10px] text-sm font-black",
          inverted ? "bg-white text-ink" : "bg-ink text-white",
        )}
      >
        R
        <span className="absolute -top-0.5 -right-0.5 size-2.5 rounded-full bg-brand-500 ring-2 ring-canvas" />
      </span>
      <span className={cn("text-lg font-black tracking-[0.18em]", inverted ? "text-white" : "text-ink")}>RISE</span>
    </Link>
  );
}
