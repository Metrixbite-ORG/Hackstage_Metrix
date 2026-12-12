import Link from "next/link";
import { Briefcase, Pencil, Plus, Users } from "lucide-react";
import type { Prisma } from "@/generated/prisma/client";
import { db } from "@/lib/db";
import { labels, t, plural } from "@/lib/i18n";
import { formatDate } from "@/lib/format";
import { EmptyState, PageHeader } from "@/components/shared";
import { StatusBadge } from "@/components/shared/status-badge";
import { Badge, Card } from "@/components/ui/primitives";
import { Button } from "@/components/ui/button";
import { formatBudget } from "./budget";
import { OpportunityStatusActions } from "./status-actions";

/** Server component listing opportunities for a publisher scope (personal or organization). */
export async function OpportunityManager({ where, newHref, title, subtitle }: { where: Prisma.OpportunityWhereInput; newHref: string; title: string; subtitle?: string }) {
  const opportunities = await db.opportunity.findMany({
    where,
    orderBy: { createdAt: "desc" },
    include: {
      event: { select: { name: true } },
      _count: { select: { applications: true } },
      applications: { where: { status: "SUBMITTED" }, select: { id: true } },
    },
  });
  return (
    <div>
      <PageHeader
        title={title}
        subtitle={subtitle ?? t.opportunities.manageSubtitle}
        actions={
          <Button asChild>
            <Link href={newHref}>
              <Plus /> {t.opportunities.new}
            </Link>
          </Button>
        }
      />
      {opportunities.length ? (
        <div className="space-y-3">
          {opportunities.map((o) => (
            <Card key={o.id} className="flex flex-col gap-4 p-5 lg:flex-row lg:items-center">
              <div className="min-w-0 flex-1">
                <div className="flex flex-wrap items-center gap-2">
                  <StatusBadge kind="opportunity" status={o.status} />
                  <Badge tone="brand">{labels.opportunityType[o.type]}</Badge>
                  {o.event && <Badge tone="outline">{o.event.name}</Badge>}
                </div>
                <Link href={`/opportunities/${o.id}`} className="mt-1.5 block truncate text-lg font-bold hover:text-brand-700">
                  {o.title}
                </Link>
                <p className="text-sm text-ink-muted">
                  {formatBudget(o)} · {o.city ?? labels.workMode[o.workMode]} · {formatDate(o.createdAt)}
                </p>
              </div>
              <div className="flex flex-wrap items-center gap-2">
                <Button asChild size="sm" variant="soft">
                  <Link href={`/app/opportunities/${o.id}/applicants`}>
                    <Users /> {plural(o._count.applications, t.opportunities.applicationsCount)}
                    {o.applications.length > 0 && <span className="ml-1 rounded-full bg-coral-500 px-1.5 text-[10px] text-white">{o.applications.length}</span>}
                  </Link>
                </Button>
                <Button asChild size="sm" variant="ghost">
                  <Link href={`/app/opportunities/${o.id}/edit`}>
                    <Pencil /> {t.common.edit}
                  </Link>
                </Button>
                <OpportunityStatusActions id={o.id} status={o.status} />
              </div>
            </Card>
          ))}
        </div>
      ) : (
        <EmptyState
          icon={Briefcase}
          title={t.opportunities.manageEmpty}
          action={
            <Button asChild>
              <Link href={newHref}>{t.opportunities.aiCreate}</Link>
            </Button>
          }
        />
      )}
    </div>
  );
}
