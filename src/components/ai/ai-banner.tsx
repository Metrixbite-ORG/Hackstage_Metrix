import Link from "next/link";
import { ArrowRight, Sparkles } from "lucide-react";
import { cn } from "@/lib/utils";

/**
 * Page-level AI entry point (server-safe): explains in one line what AI can do here and links to it.
 * Same visual language as AIButton/AIBox, so users learn to recognize AI help across the app.
 */
export function AIBanner({
  title,
  body,
  href,
  cta,
  children,
  className,
}: {
  title: string;
  body: string;
  href?: string;
  cta?: string;
  children?: React.ReactNode;
  className?: string;
}) {
  return (
    <div className={cn("relative overflow-hidden rounded-card border border-brand-200 bg-gradient-to-r from-brand-50 via-surface to-coral-100/40 p-5", className)}>
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center">
        <span className="flex size-11 shrink-0 items-center justify-center rounded-2xl bg-gradient-to-br from-brand-600 to-coral-500 text-white shadow-sm">
          <Sparkles className="size-5" aria-hidden />
        </span>
        <div className="min-w-0 flex-1">
          <p className="font-extrabold text-ink">{title}</p>
          <p className="text-sm text-ink-muted">{body}</p>
        </div>
        {href && cta && (
          <Link
            href={href}
            className="inline-flex shrink-0 items-center gap-1.5 self-start rounded-full bg-gradient-to-r from-brand-600 to-brand-500 px-4 py-2 text-sm font-semibold text-white shadow-sm transition-opacity hover:opacity-90 sm:self-center"
          >
            {cta} <ArrowRight className="size-4" />
          </Link>
        )}
      </div>
      {children && <div className="mt-4">{children}</div>}
    </div>
  );
}
