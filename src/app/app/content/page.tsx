import { Camera } from "lucide-react";
import { requireUser } from "@/lib/auth/session";
import { db } from "@/lib/db";
import { t } from "@/lib/i18n";
import { formatRelative } from "@/lib/format";
import { mediaUrl } from "@/server/storage/urls";
import { EmptyState, MediaImage, Notice, PageHeader } from "@/components/shared";
import { Badge } from "@/components/ui/primitives";

export default async function MyContentPage() {
  const user = await requireUser("/app/content");
  const submissions = await db.contentSubmission.findMany({
    where: { contributorId: user.id },
    orderBy: { createdAt: "desc" },
    include: { mediaAsset: true, event: { select: { name: true } } },
  });
  return (
    <div className="space-y-6">
      <PageHeader title={t.content.mine} subtitle={t.content.mineSubtitle} />
      <Notice tone="neutral">{t.content.rightsNote}</Notice>
      {submissions.length ? (
        <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-4">
          {submissions.map((s) => (
            <figure key={s.id} className="overflow-hidden rounded-card border border-line bg-surface">
              {s.mediaAsset.type === "VIDEO" ? (
                <video src={mediaUrl(s.mediaAsset)} preload="metadata" controls className="aspect-square w-full bg-night object-cover" />
              ) : (
                <MediaImage src={mediaUrl(s.mediaAsset, "thumb")} alt={s.description ?? s.event.name} aspect="aspect-square" />
              )}
              <figcaption className="space-y-1.5 p-3 text-xs">
                <p className="truncate font-bold">{s.event.name}</p>
                <p className="text-ink-faint">{formatRelative(s.createdAt)}</p>
                <div className="flex flex-wrap gap-1">
                  <Badge tone="outline">{t.content.visibilityOptions[s.visibility]}</Badge>
                  {s.openToLicensing && <Badge tone="success">{t.content.openToLicensing}</Badge>}
                </div>
              </figcaption>
            </figure>
          ))}
        </div>
      ) : (
        <EmptyState icon={Camera} title={t.content.mineEmpty} />
      )}
    </div>
  );
}
