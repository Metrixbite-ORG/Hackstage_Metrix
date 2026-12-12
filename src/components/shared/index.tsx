import * as React from "react";
import Link from "next/link";
import { ChevronLeft, ChevronRight, ImageIcon, Info, Sparkles, type LucideIcon } from "lucide-react";
import { cn } from "@/lib/utils";
import { t } from "@/lib/i18n";
import { Badge, Card } from "@/components/ui/primitives";

export function PageHeader({
  title,
  subtitle,
  actions,
  eyebrow,
  className,
}: {
  title: string;
  subtitle?: string;
  actions?: React.ReactNode;
  eyebrow?: React.ReactNode;
  className?: string;
}) {
  return (
    <div className={cn("mb-8 flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between", className)}>
      <div className="max-w-2xl">
        {eyebrow && <div className="mb-2">{eyebrow}</div>}
        <h1 className="text-2xl font-extrabold tracking-tight text-ink sm:text-3xl">{title}</h1>
        {subtitle && <p className="mt-1.5 text-sm text-ink-muted sm:text-base">{subtitle}</p>}
      </div>
      {actions && <div className="flex flex-wrap items-center gap-2">{actions}</div>}
    </div>
  );
}

export function SectionHeader({
  title,
  subtitle,
  href,
  linkLabel = t.common.seeAll,
  size = "lg",
}: {
  title: string;
  subtitle?: string;
  href?: string;
  linkLabel?: string;
  /** "md" for headers inside cards and dashboards. */
  size?: "lg" | "md";
}) {
  return (
    <div className={cn("flex items-end justify-between gap-4", size === "md" ? "mb-3" : "mb-5")}>
      <div>
        <h2 className={cn("font-extrabold tracking-tight text-ink", size === "md" ? "text-base" : "text-xl sm:text-2xl")}>{title}</h2>
        {subtitle && <p className="mt-1 text-sm text-ink-muted">{subtitle}</p>}
      </div>
      {href && (
        <Link href={href} className="shrink-0 text-sm font-semibold text-brand-700 hover:underline">
          {linkLabel}
        </Link>
      )}
    </div>
  );
}

export function EmptyState({
  icon: Icon = Sparkles,
  title,
  body,
  action,
  className,
}: {
  icon?: LucideIcon;
  title: string;
  body?: string;
  action?: React.ReactNode;
  className?: string;
}) {
  return (
    <div
      className={cn(
        "flex flex-col items-center justify-center rounded-card border border-dashed border-line bg-surface/60 px-6 py-14 text-center",
        className,
      )}
    >
      <span className="mb-4 flex size-12 items-center justify-center rounded-full bg-brand-50 text-brand-600">
        <Icon className="size-5" />
      </span>
      <p className="max-w-md font-semibold text-ink">{title}</p>
      {body && <p className="mt-1 max-w-md text-sm text-ink-muted">{body}</p>}
      {action && <div className="mt-5">{action}</div>}
    </div>
  );
}

export function StatCard({
  label,
  value,
  icon: Icon,
  hint,
  href,
}: {
  label: string;
  value: React.ReactNode;
  icon: LucideIcon;
  hint?: string;
  href?: string;
}) {
  const body = (
    <Card className={cn("flex h-full items-start gap-4 p-5", href && "transition-shadow hover:shadow-lift")}>
      <span className="flex size-10 shrink-0 items-center justify-center rounded-xl bg-brand-50 text-brand-600">
        <Icon className="size-5" />
      </span>
      <div className="min-w-0">
        <p className="text-sm text-ink-muted">{label}</p>
        <p className="mt-0.5 text-2xl font-extrabold tracking-tight text-ink">{value}</p>
        {hint && <p className="mt-0.5 text-xs text-ink-faint">{hint}</p>}
      </div>
    </Card>
  );
  return href ? (
    <Link href={href} className="block h-full">
      {body}
    </Link>
  ) : (
    body
  );
}

/** Image with a consistent aspect ratio and a tasteful placeholder when missing. */
export function MediaImage({
  src,
  alt,
  className,
  imgClassName,
  aspect = "aspect-[4/3]",
  priority,
}: {
  src?: string | null;
  alt: string;
  className?: string;
  imgClassName?: string;
  aspect?: string;
  priority?: boolean;
}) {
  return (
    <div className={cn("relative overflow-hidden bg-gradient-to-br from-brand-100 via-muted to-coral-100", aspect, className)}>
      {src ? (
        // Local demo/uploaded assets are already resized server-side.
        // eslint-disable-next-line @next/next/no-img-element
        <img
          src={src}
          alt={alt}
          loading={priority ? "eager" : "lazy"}
          decoding="async"
          className={cn("absolute inset-0 size-full object-cover", imgClassName)}
        />
      ) : (
        <div className="absolute inset-0 flex items-center justify-center text-brand-300">
          <ImageIcon className="size-8" aria-hidden />
        </div>
      )}
    </div>
  );
}

export function Notice({
  tone = "info",
  children,
  className,
  icon: Icon,
}: {
  tone?: "info" | "warning" | "ai" | "neutral";
  children: React.ReactNode;
  className?: string;
  icon?: LucideIcon;
}) {
  const tones = {
    info: "bg-info-50 text-info-600 border-info-600/15",
    warning: "bg-warning-50 text-warning-600 border-warning-600/15",
    ai: "bg-brand-50 text-brand-800 border-brand-200",
    neutral: "bg-muted text-ink-soft border-line",
  };
  const DefaultIcon = tone === "ai" ? Sparkles : Info;
  const I = Icon ?? DefaultIcon;
  return (
    <div className={cn("flex items-start gap-2.5 rounded-xl border px-4 py-3 text-sm", tones[tone], className)} role="note">
      <I className="mt-0.5 size-4 shrink-0" aria-hidden />
      <div className="min-w-0">{children}</div>
    </div>
  );
}

export function DemoBadge({ className }: { className?: string }) {
  return (
    <Badge tone="outline" className={className} title={t.footer.demoNotice}>
      {t.common.demoData}
    </Badge>
  );
}

/** Link-based server pagination; preserves the other search params. */
export function Pagination({
  page,
  totalPages,
  basePath,
  params,
}: {
  page: number;
  totalPages: number;
  basePath: string;
  params: Record<string, string | undefined>;
}) {
  if (totalPages <= 1) return null;
  const href = (p: number) => {
    const sp = new URLSearchParams();
    for (const [k, v] of Object.entries(params)) if (v && k !== "page") sp.set(k, v);
    sp.set("page", String(p));
    return `${basePath}?${sp.toString()}`;
  };
  const linkCls =
    "inline-flex h-9 items-center gap-1 rounded-full border border-line bg-surface px-4 text-sm font-semibold text-ink-soft hover:bg-muted";
  return (
    <nav className="mt-10 flex items-center justify-center gap-3" aria-label="Paginare">
      {page > 1 ? (
        <Link href={href(page - 1)} className={linkCls}>
          <ChevronLeft className="size-4" /> {t.common.previous}
        </Link>
      ) : (
        <span className={cn(linkCls, "pointer-events-none opacity-40")}>
          <ChevronLeft className="size-4" /> {t.common.previous}
        </span>
      )}
      <span className="text-sm text-ink-muted">
        {t.common.page} {page} {t.common.of} {totalPages}
      </span>
      {page < totalPages ? (
        <Link href={href(page + 1)} className={linkCls}>
          {t.common.nextPage} <ChevronRight className="size-4" />
        </Link>
      ) : (
        <span className={cn(linkCls, "pointer-events-none opacity-40")}>
          {t.common.nextPage} <ChevronRight className="size-4" />
        </span>
      )}
    </nav>
  );
}

/** Several key numbers in one card (instead of a row of disconnected stat boxes). */
export function StatStrip({ items, className }: { items: { label: string; value: React.ReactNode; icon: LucideIcon; hint?: string; href?: string }[]; className?: string }) {
  return (
    <Card className={cn("grid grid-cols-2 divide-line overflow-hidden lg:grid-cols-4 lg:divide-x", className)}>
      {items.map((s, i) => {
        const inner = (
          <>
            <span className="flex size-9 shrink-0 items-center justify-center rounded-xl bg-brand-50 text-brand-600">
              <s.icon className="size-[18px]" />
            </span>
            <span className="min-w-0">
              <span className="block truncate text-xs font-semibold text-ink-muted">{s.label}</span>
              <span className="block text-xl font-extrabold tracking-tight text-ink">{s.value}</span>
              {s.hint && <span className="block truncate text-[11px] text-ink-faint">{s.hint}</span>}
            </span>
          </>
        );
        const cls = cn("flex items-start gap-3 p-4", i % 2 === 1 && "border-l border-line lg:border-l-0", i >= 2 && "border-t border-line lg:border-t-0");
        return s.href ? (
          <Link key={s.label} href={s.href} className={cn(cls, "transition-colors hover:bg-muted/60")}>
            {inner}
          </Link>
        ) : (
          <div key={s.label} className={cls}>
            {inner}
          </div>
        );
      })}
    </Card>
  );
}
