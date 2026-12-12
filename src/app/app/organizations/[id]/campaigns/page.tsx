import Link from "next/link";
import { Megaphone, Plus } from "lucide-react";
import { requireOrgMember } from "@/lib/auth/org";
import { db } from "@/lib/db";
import { labels, t } from "@/lib/i18n";
import { formatDate } from "@/lib/format";
import { EmptyState, PageHeader } from "@/components/shared";
import { Badge, Card } from "@/components/ui/primitives";
import { Button } from "@/components/ui/button";

export default async function CampaignsPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const { organization } = await requireOrgMember(id);
  const campaigns = await db.campaign.findMany({
    where: { organizationId: id },
    orderBy: { createdAt: "desc" },
    include: { event: { select: { name: true } }, _count: { select: { licenseRequests: true, candidates: true } } },
  });
  const newHref = `/app/organizations/${id}/campaigns/new`;
  return (
    <div>
      <PageHeader
        title={`${t.campaigns.title} · ${organization.name}`}
        subtitle={t.campaigns.subtitle}
        actions={
          <Button asChild>
            <Link href={newHref}>
              <Plus /> {t.campaigns.new}
            </Link>
          </Button>
        }
      />
      {campaigns.length ? (
        <div className="space-y-3">
          {campaigns.map((c) => (
            <Link key={c.id} href={`/app/organizations/${id}/campaigns/${c.id}`} className="block">
              <Card className="flex flex-col gap-2 p-5 transition-shadow hover:shadow-lift sm:flex-row sm:items-center">
                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap gap-2">
                    <Badge tone={c.status === "ACTIVE" ? "success" : "neutral"}>{labels.campaignStatus[c.status]}</Badge>
                    {c.event && <Badge tone="outline">{c.event.name}</Badge>}
                    {c.paidAdvertising && <Badge tone="warning">{t.campaigns.paidAds}</Badge>}
                  </div>
                  <p className="mt-1.5 truncate text-lg font-bold">{c.name}</p>
                  <p className="text-sm text-ink-muted">
                    {c.objective ?? "-"} · {formatDate(c.createdAt)}
                  </p>
                </div>
                <div className="flex gap-4 text-sm text-ink-muted">
                  <span>
                    {t.campaigns.candidates}: <strong className="text-ink">{c._count.candidates}</strong>
                  </span>
                  <span>
                    {t.campaigns.requests}: <strong className="text-ink">{c._count.licenseRequests}</strong>
                  </span>
                </div>
              </Card>
            </Link>
          ))}
        </div>
      ) : (
        <EmptyState
          icon={Megaphone}
          title={t.campaigns.empty}
          action={
            <Button asChild>
              <Link href={newHref}>{t.campaigns.new}</Link>
            </Button>
          }
        />
      )}
    </div>
  );
}
