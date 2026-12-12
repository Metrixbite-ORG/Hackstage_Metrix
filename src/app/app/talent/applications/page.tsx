import Link from "next/link";
import { Send } from "lucide-react";
import { requireTalent } from "@/lib/auth/talent";
import { db } from "@/lib/db";
import { t } from "@/lib/i18n";
import { formatDate, formatMoney } from "@/lib/format";
import { EmptyState, PageHeader } from "@/components/shared";
import { StatusBadge } from "@/components/shared/status-badge";
import { Card } from "@/components/ui/primitives";
import { Button } from "@/components/ui/button";
import { WithdrawButton } from "@/features/opportunities/applicant-controls";
import { talentCanWithdraw } from "@/server/services/application-rules";

export default async function TalentApplicationsPage() {
  const { profile } = await requireTalent("/app/talent/applications");
  const applications = await db.application.findMany({
    where: { talentProfileId: profile.id },
    orderBy: { updatedAt: "desc" },
    include: { opportunity: { include: { organization: { select: { name: true } }, createdBy: { select: { name: true } } } } },
  });
  return (
    <div>
      <PageHeader
        title={t.applications.title}
        subtitle={t.applications.subtitle}
        actions={
          <Button asChild>
            <Link href="/app/talent/opportunities">{t.dashboard.gigFinderCta}</Link>
          </Button>
        }
      />
      {applications.length ? (
        <div className="space-y-3">
          {applications.map((a) => (
            <Card key={a.id} className="flex flex-col gap-3 p-5 sm:flex-row sm:items-center">
              <div className="min-w-0 flex-1">
                <Link href={`/opportunities/${a.opportunityId}`} className="block truncate font-bold hover:text-brand-700">
                  {a.opportunity.title}
                </Link>
                <p className="text-sm text-ink-muted">
                  {a.opportunity.organization?.name ?? a.opportunity.createdBy.name} · {t.applications.submittedAt} {formatDate(a.submittedAt)}
                  {a.proposedPriceMinor != null && ` · ${formatMoney(a.proposedPriceMinor, a.currency)}`}
                </p>
              </div>
              <div className="flex items-center gap-2">
                <StatusBadge kind="application" status={a.status} />
                {talentCanWithdraw(a.status) && <WithdrawButton id={a.id} />}
              </div>
            </Card>
          ))}
        </div>
      ) : (
        <EmptyState icon={Send} title={t.applications.empty} />
      )}
    </div>
  );
}
