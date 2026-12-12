import Link from "next/link";
import { Scale } from "lucide-react";
import { requireOrgMember } from "@/lib/auth/org";
import { db } from "@/lib/db";
import { labels, t } from "@/lib/i18n";
import { formatDate, formatMoney } from "@/lib/format";
import { mediaUrl } from "@/server/storage/urls";
import { EmptyState, MediaImage, Notice, PageHeader } from "@/components/shared";
import { Badge, Card } from "@/components/ui/primitives";

export default async function OrgLicensesPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const { organization } = await requireOrgMember(id);
  const requests = await db.licenseRequest.findMany({
    where: { organizationId: id },
    orderBy: { updatedAt: "desc" },
    include: {
      campaign: { select: { name: true } },
      recipient: { select: { name: true } },
      submission: { include: { mediaAsset: true } },
      terms: { where: { status: "ACCEPTED" }, take: 1 },
    },
  });
  const active = requests.filter((r) => r.licenseStatus === "ACTIVE");
  const now = new Date();
  return (
    <div className="space-y-8">
      <PageHeader title={`${t.licensing.orgTitle} · ${organization.name}`} subtitle={t.licensing.orgSubtitle} />
      <section>
        <h2 className="mb-3 text-xl font-extrabold">{t.licensing.ready}</h2>
        {active.length ? (
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {active.map((r) => {
              const terms = r.terms[0];
              const expired = terms && terms.endDate < now;
              return (
                <Link key={r.id} href={`/app/licenses/${r.id}`}>
                  <Card className="overflow-hidden transition-shadow hover:shadow-lift">
                    <MediaImage src={mediaUrl(r.submission.mediaAsset, "thumb")} alt="" aspect="aspect-[4/3]" />
                    <div className="space-y-1.5 p-4 text-sm">
                      <div className="flex flex-wrap gap-1.5">
                        <Badge tone={expired ? "danger" : "success"}>{expired ? labels.licenseStatus.EXPIRED : labels.licenseStatus.ACTIVE}</Badge>
                        <Badge tone="outline">{labels.compensationStatus[r.compensationStatus]}</Badge>
                      </div>
                      <p className="font-bold">{r.campaign.name}</p>
                      <p className="text-ink-muted">
                        {t.content.contributor}: {r.recipient.name}
                      </p>
                      {terms && (
                        <p className="text-xs text-ink-muted">
                          {terms.platforms.join(", ")} · {terms.territory} · {terms.paidAdvertising ? t.licensing.paidAds : t.licensing.organic} · {t.licensing.expires}:{" "}
                          {formatDate(terms.endDate)}
                          {terms.compensationMinor ? ` · ${formatMoney(terms.compensationMinor, terms.currency)}` : ""}
                        </p>
                      )}
                    </div>
                  </Card>
                </Link>
              );
            })}
          </div>
        ) : (
          <EmptyState icon={Scale} title={t.licensing.readyEmpty} />
        )}
      </section>
      <section>
        <h2 className="mb-3 text-xl font-extrabold">{t.campaigns.requests}</h2>
        <Notice tone="warning" className="mb-3">
          {t.licensing.rightsHint}
        </Notice>
        {requests.length ? (
          <Card className="divide-y divide-line">
            {requests.map((r) => (
              <Link key={r.id} href={`/app/licenses/${r.id}`} className="flex items-center gap-3 p-4 hover:bg-muted/60">
                <MediaImage src={mediaUrl(r.submission.mediaAsset, "thumb")} alt="" aspect="aspect-square" className="w-12 shrink-0 rounded-lg" />
                <div className="min-w-0 flex-1">
                  <p className="truncate font-semibold">{r.campaign.name}</p>
                  <p className="truncate text-sm text-ink-muted">{r.recipient.name}</p>
                </div>
                <div className="flex flex-col items-end gap-1">
                  <Badge tone="brand">{labels.licenseRequestStatus[r.status]}</Badge>
                  <Badge tone={r.licenseStatus === "ACTIVE" ? "success" : r.licenseStatus === "REJECTED" ? "danger" : "warning"}>{labels.licenseStatus[r.licenseStatus]}</Badge>
                </div>
              </Link>
            ))}
          </Card>
        ) : (
          <p className="text-sm text-ink-muted">{t.campaigns.noRequests}</p>
        )}
      </section>
    </div>
  );
}
