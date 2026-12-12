import Link from "next/link";
import { RefreshCw, Target, ThumbsUp, TriangleAlert } from "lucide-react";
import { requireTalent } from "@/lib/auth/talent";
import { db } from "@/lib/db";
import { t } from "@/lib/i18n";
import { findGigsForTalent } from "@/server/matching/gig-finder";
import { opportunityCardInclude } from "@/server/services/opportunity-queries";
import { profileCompleteness } from "@/server/services/profile-completeness";
import { EmptyState, Notice, PageHeader } from "@/components/shared";
import { StatusBadge } from "@/components/shared/status-badge";
import { Button } from "@/components/ui/button";
import { OpportunityCard } from "@/features/opportunities/opportunity-card";

export default async function GigFinderPage() {
  const { profile } = await requireTalent("/app/talent/opportunities");
  const [matches, completeness] = await Promise.all([findGigsForTalent(profile.id), profileCompleteness(profile.id)]);
  const [opps, apps] = await Promise.all([
    db.opportunity.findMany({ where: { id: { in: matches.map((m) => m.opportunityId) } }, include: opportunityCardInclude }),
    db.application.findMany({ where: { talentProfileId: profile.id, opportunityId: { in: matches.map((m) => m.opportunityId) } } }),
  ]);
  const byId = new Map(opps.map((o) => [o.id, o]));
  const appBy = new Map(apps.map((a) => [a.opportunityId, a]));

  return (
    <div className="space-y-6">
      <PageHeader
        title={t.gigFinder.title}
        subtitle={t.gigFinder.subtitle}
        actions={
          <Button asChild variant="secondary">
            <Link href="/app/talent/opportunities">
              <RefreshCw /> {t.gigFinder.rerun}
            </Link>
          </Button>
        }
      />
      <Notice tone="ai" icon={Target}>
        {t.gigFinder.noAutoApply} {t.aiSearch.matchDisclaimer}
      </Notice>
      {completeness.percent < 60 && (
        <Notice tone="warning">
          {t.gigFinder.needProfile}{" "}
          <Link href="/app/talent/profile" className="font-semibold underline">
            {t.dashboard.editProfile}
          </Link>
        </Notice>
      )}
      {matches.length ? (
        <div className="space-y-4">
          {matches.map((m) => {
            const o = byId.get(m.opportunityId);
            if (!o) return null;
            const app = appBy.get(o.id);
            return (
              <OpportunityCard
                key={o.id}
                opportunity={o}
                extra={
                  <div className="rounded-xl bg-brand-50 p-3">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <p className="text-sm font-bold text-brand-800">
                        {t.aiSearch.matchLabel}: {m.score}%
                      </p>
                      {app && app.status !== "WITHDRAWN" ? (
                        <StatusBadge kind="application" status={app.status} />
                      ) : (
                        <Button asChild size="sm">
                          <Link href={`/opportunities/${o.id}`}>{t.opportunities.applyTitle}</Link>
                        </Button>
                      )}
                    </div>
                    <p className="mt-2 text-xs font-semibold text-ink-soft">{t.gigFinder.whyRelevant}</p>
                    <ul className="mt-1 grid gap-1 text-xs text-ink-soft sm:grid-cols-2">
                      {m.reasons.map((r) => (
                        <li key={r} className="flex items-start gap-1.5">
                          <ThumbsUp className="mt-0.5 size-3 shrink-0 text-brand-600" /> {r}
                        </li>
                      ))}
                      {m.cautions.map((c) => (
                        <li key={c} className="flex items-start gap-1.5 text-warning-600">
                          <TriangleAlert className="mt-0.5 size-3 shrink-0" /> {c}
                        </li>
                      ))}
                    </ul>
                  </div>
                }
              />
            );
          })}
        </div>
      ) : (
        <EmptyState icon={Target} title={t.gigFinder.empty} />
      )}
    </div>
  );
}
