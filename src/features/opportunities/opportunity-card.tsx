import Link from "next/link";
import { BadgeCheck, CalendarDays, MapPin, Repeat, Users, Wallet } from "lucide-react";
import type { OpportunityCardRow } from "@/server/services/opportunity-queries";
import { formatDate } from "@/lib/format";
import { labels, t, plural } from "@/lib/i18n";
import { cn } from "@/lib/utils";
import { Avatar, Badge } from "@/components/ui/primitives";
import { formatBudget } from "./budget";

export function OpportunityCard({
  opportunity: o,
  extra,
  className,
}: {
  opportunity: OpportunityCardRow;
  extra?: React.ReactNode;
  className?: string;
}) {
  const publisher = o.organization?.name ?? o.createdBy.name;
  return (
    <article className={cn("group relative rounded-card border border-line bg-surface p-5 shadow-card transition-shadow hover:shadow-lift", className)}>
      <Link href={`/opportunities/${o.id}`} className="absolute inset-0 z-10" aria-label={o.title} />
      <div className="flex items-start gap-4">
        <Avatar src={o.organization?.logoUrl} name={publisher} size="md" className="rounded-xl" />
        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-center gap-2">
            <Badge tone="brand">{labels.opportunityType[o.type]}</Badge>
            {o.budgetType === "UNPAID" && <Badge tone="warning">{t.opportunities.unpaidWarning}</Badge>}
            {o.workMode !== "ON_SITE" && <Badge tone="info">{labels.workMode[o.workMode]}</Badge>}
          </div>
          <h3 className="mt-2 text-lg font-bold text-ink group-hover:text-brand-700">{o.title}</h3>
          <p className="mt-0.5 flex items-center gap-1 text-sm text-ink-muted">
            {publisher}
            {o.organization?.isVerified && <BadgeCheck className="size-4 text-brand-600" aria-label={t.organizations.verified} />}
          </p>
          <p className="mt-2 line-clamp-2 text-sm text-ink-soft">{o.description}</p>
          <div className="mt-3 flex flex-wrap gap-x-4 gap-y-1.5 text-xs font-medium text-ink-muted">
            <span className="flex items-center gap-1">
              <Wallet className="size-3.5" aria-hidden /> {formatBudget(o)}
            </span>
            {o.city && (
              <span className="flex items-center gap-1">
                <MapPin className="size-3.5" aria-hidden /> {o.city}
              </span>
            )}
            {o.startDate && (
              <span className="flex items-center gap-1">
                <CalendarDays className="size-3.5" aria-hidden /> {formatDate(o.startDate)}
              </span>
            )}
            {o.recurrence && (
              <span className="flex items-center gap-1">
                <Repeat className="size-3.5" aria-hidden /> {o.recurrence}
              </span>
            )}
            <span className="flex items-center gap-1">
              <Users className="size-3.5" aria-hidden /> {plural(o._count.applications, t.opportunities.applicationsCount)}
            </span>
          </div>
          {extra && <div className="relative z-20 mt-4">{extra}</div>}
        </div>
      </div>
    </article>
  );
}
