import Link from "next/link";
import { notFound } from "next/navigation";
import { CalendarCheck, CalendarX, ExternalLink, Pencil, Users } from "lucide-react";
import { requireUser } from "@/lib/auth/session";
import { db } from "@/lib/db";
import { labels, t } from "@/lib/i18n";
import { formatDate, formatMoney } from "@/lib/format";
import { assertCanManageOpportunity } from "@/server/permissions";
import { mediaUrl } from "@/server/storage/urls";
import { EmptyState, MediaImage, Notice, PageHeader } from "@/components/shared";
import { StatusBadge } from "@/components/shared/status-badge";
import { unavailableTalentIds } from "@/server/services/availability";
import { ApplicantCompare } from "@/features/opportunities/applicant-compare";
import { Avatar, Badge, Card } from "@/components/ui/primitives";
import { Button } from "@/components/ui/button";
import { ApplicantControls } from "@/features/opportunities/applicant-controls";
import { OpportunityStatusActions } from "@/features/opportunities/status-actions";
import { BookingRequestDialog } from "@/features/bookings/booking-request-dialog";
import { formatBudget } from "@/features/opportunities/budget";
import type { ApplicationStatus } from "@/generated/prisma/enums";

export default async function ApplicantsPage({ params, searchParams }: { params: Promise<{ id: string }>; searchParams: Promise<{ status?: string; saved?: string }> }) {
  const { id } = await params;
  const sp = await searchParams;
  const user = await requireUser(`/app/opportunities/${id}/applicants`);
  try {
    // Authorization: creator or org member with applicant permission. Others get a 404.
    await assertCanManageOpportunity(user.id, id);
  } catch {
    notFound();
  }
  const opportunity = await db.opportunity.findUniqueOrThrow({ where: { id }, include: { organization: true } });
  const statusFilter = Object.keys(labels.applicationStatus).includes(sp.status ?? "") ? (sp.status as ApplicationStatus) : undefined;
  const applications = await db.application.findMany({
    where: { opportunityId: id, ...(statusFilter ? { status: statusFilter } : {}), ...(sp.saved === "1" ? { isSaved: true } : {}) },
    orderBy: [{ isSaved: "desc" }, { submittedAt: "desc" }],
    include: {
      talentProfile: {
        select: {
          id: true,
          slug: true,
          displayName: true,
          headline: true,
          avatarUrl: true,
          city: true,
          showCity: true,
          services: { where: { status: "PUBLISHED" }, select: { id: true, title: true } },
        },
      },
      portfolioItems: { include: { mediaAsset: true } },
    },
  });
  // Calendar check for the gig dates (blocked periods or confirmed collaborations). Informational only.
  const busy = opportunity.startDate
    ? await unavailableTalentIds(applications.map((a) => a.talentProfileId), opportunity.startDate, opportunity.endDate ?? opportunity.startDate)
    : null;
  const filters: { label: string; href: string; active: boolean }[] = [
    { label: t.applications.filterAll, href: `?`, active: !statusFilter && sp.saved !== "1" },
    { label: t.applications.savedApplicant, href: `?saved=1`, active: sp.saved === "1" },
    ...(["SUBMITTED", "SHORTLISTED", "NEGOTIATION", "ACCEPTED", "REJECTED"] as const).map((s) => ({
      label: labels.applicationStatus[s],
      href: `?status=${s}`,
      active: statusFilter === s,
    })),
  ];

  return (
    <div className="space-y-6">
      <PageHeader
        title={opportunity.title}
        subtitle={`${t.applications.applicantsTitle} · ${opportunity.organization?.name ?? t.opportunities.personal} · ${formatBudget(opportunity)}`}
        eyebrow={<StatusBadge kind="opportunity" status={opportunity.status} />}
        actions={
          <>
            <Button asChild variant="ghost" size="sm">
              <Link href={`/opportunities/${id}`}>
                <ExternalLink /> {t.common.view}
              </Link>
            </Button>
            <Button asChild variant="secondary" size="sm">
              <Link href={`/app/opportunities/${id}/edit`}>
                <Pencil /> {t.common.edit}
              </Link>
            </Button>
            <OpportunityStatusActions id={id} status={opportunity.status} />
          </>
        }
      />
      <Notice tone="neutral">
        {t.applications.humanReview} {t.applications.acceptedNote}
      </Notice>
      <div className="flex flex-wrap gap-2">
        {filters.map((f) => (
          <Link
            key={f.label}
            href={f.href}
            className={`rounded-full px-3.5 py-1.5 text-sm font-semibold ${f.active ? "bg-ink text-white" : "border border-line bg-surface text-ink-soft hover:bg-muted"}`}
          >
            {f.label}
          </Link>
        ))}
      </div>
      {applications.length > 1 && (
        <div className="mb-6">
          <ApplicantCompare opportunityId={opportunity.id} />
        </div>
      )}
      {applications.length ? (
        <div className="space-y-4">
          {applications.map((a) => (
            <Card key={a.id} className="p-5">
              <div className="flex flex-col gap-4 sm:flex-row sm:items-start">
                <Avatar src={a.talentProfile.avatarUrl} name={a.talentProfile.displayName} size="lg" />
                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <Link href={`/talent/${a.talentProfile.slug}`} className="text-lg font-bold hover:text-brand-700">
                      {a.talentProfile.displayName}
                    </Link>
                    <StatusBadge kind="application" status={a.status} />
                    {busy &&
                      (busy.has(a.talentProfileId) ? (
                        <Badge tone="coral">
                          <CalendarX /> {t.calendar.applicantBusy}
                        </Badge>
                      ) : (
                        <Badge tone="success">
                          <CalendarCheck /> {t.calendar.applicantFree}
                        </Badge>
                      ))}
                    {a.proposedPriceMinor != null && <Badge tone="outline">{t.applications.proposedPrice}: {formatMoney(a.proposedPriceMinor, a.currency)}</Badge>}
                  </div>
                  <p className="text-sm text-ink-muted">
                    {a.talentProfile.headline}
                    {a.talentProfile.showCity && a.talentProfile.city ? ` · ${a.talentProfile.city}` : ""} · {t.applications.submittedAt} {formatDate(a.submittedAt)}
                  </p>
                  <p className="mt-3 text-sm leading-relaxed whitespace-pre-line text-ink-soft">{a.message}</p>
                  {a.notes && <p className="mt-2 text-sm text-ink-muted italic">{a.notes}</p>}
                  {a.portfolioItems.length > 0 && (
                    <div className="mt-3">
                      <p className="mb-1.5 text-xs font-bold text-ink-faint uppercase">{t.applications.portfolio}</p>
                      <div className="flex gap-2 overflow-x-auto">
                        {a.portfolioItems
                          .filter((p) => p.mediaAsset.type === "IMAGE")
                          .map((p) => (
                            <MediaImage key={p.mediaAssetId} src={mediaUrl(p.mediaAsset)} alt={p.mediaAsset.title ?? ""} aspect="aspect-square" className="w-24 shrink-0 rounded-lg" />
                          ))}
                      </div>
                    </div>
                  )}
                  <div className="mt-4 flex flex-wrap items-center gap-2">
                    <ApplicantControls id={a.id} status={a.status} saved={a.isSaved} />
                    {(a.status === "ACCEPTED" || a.status === "NEGOTIATION" || a.status === "SHORTLISTED") && (
                      <BookingRequestDialog
                        talentProfileId={a.talentProfile.id}
                        talentName={a.talentProfile.displayName}
                        services={a.talentProfile.services}
                        organizations={opportunity.organization ? [{ id: opportunity.organization.id, name: opportunity.organization.name }] : []}
                        applicationId={a.id}
                        signedIn
                        loginNext=""
                        label={t.applications.sendOffer}
                        variant="soft"
                      />
                    )}
                  </div>
                </div>
              </div>
            </Card>
          ))}
        </div>
      ) : (
        <EmptyState icon={Users} title={t.applications.applicantsEmpty} />
      )}
    </div>
  );
}
