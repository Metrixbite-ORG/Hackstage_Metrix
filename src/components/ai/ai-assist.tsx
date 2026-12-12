"use client";
import * as React from "react";
import { Loader2, Sparkles, X } from "lucide-react";
import { t } from "@/lib/i18n";
import { cn } from "@/lib/utils";

/**
 * Contextual AI design pattern (use everywhere AI helps inside a workflow):
 * - <AIButton>: the recognizable violet-gradient pill with a sparkle.
 * - <AIBox>: the inline panel that opens next to the field it helps with.
 * Rule: AI only fills editable fields; it never saves, publishes or sends anything.
 */
export function AIButton({
  children,
  pending,
  size = "md",
  className,
  ...props
}: React.ButtonHTMLAttributes<HTMLButtonElement> & { pending?: boolean; size?: "sm" | "md" }) {
  return (
    <button
      type="button"
      {...props}
      disabled={props.disabled || pending}
      className={cn(
        "group relative inline-flex w-fit shrink-0 cursor-pointer items-center gap-1.5 rounded-full bg-gradient-to-r from-brand-600 via-brand-500 to-coral-500 p-px font-semibold transition-shadow hover:shadow-[0_0_0_4px_var(--color-brand-100)] disabled:cursor-not-allowed disabled:opacity-60",
        className,
      )}
    >
      <span className={cn("inline-flex items-center gap-1.5 rounded-full bg-surface text-brand-700 group-hover:bg-brand-50", size === "sm" ? "px-2.5 py-1 text-xs" : "px-3.5 py-1.5 text-sm")}>
        {pending ? <Loader2 className="size-3.5 animate-spin" aria-hidden /> : <Sparkles className="size-3.5" aria-hidden />}
        {pending ? t.ai.generating : children}
      </span>
    </button>
  );
}

export function AIBox({ title, onClose, children, className }: { title: string; onClose?: () => void; children: React.ReactNode; className?: string }) {
  return (
    <div className={cn("relative space-y-3 rounded-xl border border-brand-200 bg-gradient-to-br from-brand-50 to-surface p-4", className)}>
      <div className="flex items-center justify-between gap-2">
        <p className="flex items-center gap-1.5 text-sm font-bold text-brand-800">
          <Sparkles className="size-4" aria-hidden /> {title}
        </p>
        {onClose && (
          <button type="button" onClick={onClose} aria-label={t.common.close} className="cursor-pointer rounded-full p-1 text-ink-muted hover:bg-brand-100">
            <X className="size-4" />
          </button>
        )}
      </div>
      {children}
    </div>
  );
}

/** One-line hint that tells users what AI can do in this section. */
export function AIHint({ children, className }: { children: React.ReactNode; className?: string }) {
  return (
    <p className={cn("flex items-center gap-1.5 text-xs text-brand-700", className)}>
      <Sparkles className="size-3.5 shrink-0" aria-hidden /> {children}
    </p>
  );
}
