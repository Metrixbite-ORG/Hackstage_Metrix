import Link from "next/link";
import { notFound } from "next/navigation";
import { requireOrgMember } from "@/lib/auth/org";
import { db } from "@/lib/db";
import { labels, t } from "@/lib/i18n";
import { formatDate, formatMoney } from "@/lib/format";
import { roleAllows } from "@/server/permissions";
import { mediaUrl } from "@/server/storage/urls";
import { MediaImage, PageHeader } from "@/components/shared";
import { Badge, Card } from "@/components/ui/primitives";
import { ContentFinder } from "@/features/licensing/content-finder";
import { LicenseRequestDialog } from "@/features/licensing/license-request-dialog";

function inDays(n: number) {
  return new Date(Date.now() + n * 86400000).toISOString().slice(0, 10);
}

export default async function CampaignPage({ params }: { params: Promise<{ id: string; campaignId: string }> }) {
  const { id, campaignId } = await params;
  const { membership } = await requireOrgMember(id);
  if (!roleAllows(membership.role, "manageCampaigns")) notFound();
  const campaign = await db.campaign.findFirst({
    where: { id: campaignId, organizationId: id },
    include: {
      event: { select: { name: true } },
      candidates: { include: { submission: { include: { mediaAsset: true, contributor: { select: { name: true } } } } }, orderBy: { createdAt: "desc" } },
      licenseRequests: {
        orderBy: { createdAt: "desc" },
        include: { submission: { include: { mediaAsset: true } }, recipient: { select: { name: true } } },
      },
    },
  });
  if (!campaign) notFound();
  const requestedIds = campaign.licenseRequests.map((r) => r.submissionId);
  const defaults = {
    intendedUsage: campaign.objective ?? campaign.name,
    platforms: campaign.platforms.join(", ") || "Instagram, TikTok",
    paidAdvertising: campaign.paidAdvertising,
    territory: campaign.territory ?? "România",
    startDate: inDays(1),
    endDate: inDays(30 * (campaign.usageDurationMonths ?? 6)),
  };

  return (
    <div className="space-y-6">
      <PageHeader
        title={campaign.name}
        subtitle={campaign.description ?? undefined}
        eyebrow={
          <div className="flex flex-wrap gap-2">
            <Badge tone="success">{labels.campaignStatus[campaign.status]}</Badge>
            {campaign.event && <Badge tone="outline">{campaign.event.name}</Badge>}
            {campaign.paidAdvertising && <Badge tone="warning">{t.campaigns.paidAds}</Badge>}
          </div>
        }
      />
      <Card className="grid gap-4 p-5 text-sm sm:grid-cols-2 lg:grid-cols-4">
        <p>
          <span className="block text-xs text-ink-muted">{t.campaigns.objective}</span> {campaign.objective ?? "-"}
        </p>
        <p>
          <span className="block text-xs text-ink-muted">{t.campaigns.platforms}</span> {campaign.platforms.join(", ") || "-"}
        </p>
        <p>
          <span className="block text-xs text-ink-muted">{t.campaigns.territory}</span> {campaign.territory ?? "-"} ·{" "}
          {campaign.usageDurationMonths ? `${campaign.usageDurationMonths} luni` : "-"}
        </p>
        <p>
          <span className="block text-xs text-ink-muted">{t.campaigns.budget}</span> {campaign.budgetMinor != null ? formatMoney(campaign.budgetMinor) : "-"}
          {campaign.deadline ? ` · ${formatDate(campaign.deadline)}` : ""}
        </p>
      </Card>

      <ContentFinder campaignId={campaign.id} candidateIds={campaign.candidates.map((c) => c.submissionId)} requestedIds={requestedIds} defaults={defaults} />

      {campaign.candidates.length > 0 && (
        <Card className="p-6">
          <p className="mb-3 text-lg font-bold">{t.campaigns.candidates}</p>
          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
            {campaign.candidates.map((c) => (
              <div key={c.submissionId} className="overflow-hidden rounded-xl border border-line">
                <MediaImage src={mediaUrl(c.submission.mediaAsset, "thumb")} alt={c.submission.description ?? ""} aspect="aspect-square" />
                <div className="space-y-2 p-2 text-xs">
                  <p className="truncate font-semibold">{c.submission.contributor.name}</p>
                  {requestedIds.includes(c.submissionId) ? (
                    <Badge tone="brand">{t.campaigns.requests}</Badge>
                  ) : c.submission.openToLicensing ? (
                    <LicenseRequestDialog campaignId={campaign.id} submissionId={c.submissionId} defaults={defaults} />
                  ) : (
                    <Badge>{t.content.notOpen}</Badge>
                  )}
                </div>
              </div>
            ))}
          </div>
        </Card>
      )}

      <Card className="p-6">
        <p className="mb-3 text-lg font-bold">{t.campaigns.requests}</p>
        {campaign.licenseRequests.length ? (
          <ul className="divide-y divide-line">
            {campaign.licenseRequests.map((r) => (
              <li key={r.id}>
                <Link href={`/app/licenses/${r.id}`} className="flex items-center gap-3 py-3 hover:opacity-80">
                  <MediaImage src={mediaUrl(r.submission.mediaAsset, "thumb")} alt="" aspect="aspect-square" className="w-12 shrink-0 rounded-lg" />
                  <span className="min-w-0 flex-1">
                    <span className="block truncate text-sm font-semibold">{r.recipient.name}</span>
                    <span className="block text-xs text-ink-muted">{labels.licenseRequestStatus[r.status]}</span>
                  </span>
                  <Badge tone={r.licenseStatus === "ACTIVE" ? "success" : r.licenseStatus === "REJECTED" ? "danger" : "warning"}>{labels.licenseStatus[r.licenseStatus]}</Badge>
                </Link>
              </li>
            ))}
          </ul>
        ) : (
          <p className="text-sm text-ink-muted">{t.campaigns.noRequests}</p>
        )}
      </Card>
    </div>
  );
}
