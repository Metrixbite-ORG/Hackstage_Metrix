import Link from "next/link";
import { Scale } from "lucide-react";
import { requireUser } from "@/lib/auth/session";
import { db } from "@/lib/db";
import { labels, t } from "@/lib/i18n";
import { formatRelative } from "@/lib/format";
import { mediaUrl } from "@/server/storage/urls";
import { EmptyState, MediaImage, Notice, PageHeader } from "@/components/shared";
import { Badge, Card } from "@/components/ui/primitives";

export default async function MyLicensesPage() {
  const user = await requireUser("/app/licenses");
  const requests = await db.licenseRequest.findMany({
    where: { recipientId: user.id },
    orderBy: { updatedAt: "desc" },
    include: { campaign: { select: { name: true } }, organization: { select: { name: true } }, submission: { include: { mediaAsset: true } } },
  });
  return (
    <div className="space-y-6">
      <PageHeader title={t.licensing.title} subtitle={t.licensing.subtitle} />
      <Notice tone="neutral">{t.content.rightsNote}</Notice>
      {requests.length ? (
        <Card className="divide-y divide-line">
          {requests.map((r) => (
            <Link key={r.id} href={`/app/licenses/${r.id}`} className="flex items-center gap-3 p-4 hover:bg-muted/60">
              <MediaImage src={mediaUrl(r.submission.mediaAsset, "thumb")} alt="" aspect="aspect-square" className="w-14 shrink-0 rounded-lg" />
              <div className="min-w-0 flex-1">
                <p className="truncate font-semibold">{r.organization.name}</p>
                <p className="truncate text-sm text-ink-muted">
                  {r.campaign.name} · {formatRelative(r.updatedAt)}
                </p>
              </div>
              <div className="flex flex-col items-end gap-1">
                <Badge tone="brand">{labels.licenseRequestStatus[r.status]}</Badge>
                <Badge tone={r.licenseStatus === "ACTIVE" ? "success" : "outline"}>{labels.licenseStatus[r.licenseStatus]}</Badge>
              </div>
            </Link>
          ))}
        </Card>
      ) : (
        <EmptyState icon={Scale} title={t.licensing.empty} />
      )}
    </div>
  );
}
