import { Images } from "lucide-react";
import { requireTalent } from "@/lib/auth/talent";
import { db } from "@/lib/db";
import { env } from "@/lib/env";
import { t } from "@/lib/i18n";
import { mediaUrl } from "@/server/storage/urls";
import { EmptyState, PageHeader } from "@/components/shared";
import { UploadZone } from "@/features/portfolio/upload-zone";
import { PortfolioManager } from "@/features/portfolio/portfolio-manager";
import { AIBanner } from "@/components/ai/ai-banner";

export default async function PortfolioPage() {
  const { profile } = await requireTalent("/app/talent/portfolio");
  const [items, collections] = await Promise.all([
    db.portfolioItem.findMany({
      where: { talentProfileId: profile.id },
      orderBy: [{ sortOrder: "asc" }, { createdAt: "asc" }],
      include: { mediaAsset: true },
    }),
    db.portfolioCollection.findMany({ where: { talentProfileId: profile.id }, orderBy: { sortOrder: "asc" } }),
  ]);
  return (
    <div className="space-y-8">
      <PageHeader title={t.portfolio.title} subtitle={t.portfolio.subtitle} />
      <AIBanner title={t.aiEntry.portfolioTitle} body={t.aiEntry.portfolioBody} href="/app/talent/showcase" cta={t.aiEntry.showcaseCta} />
      <UploadZone maxMb={env.MAX_UPLOAD_SIZE_MB} />
      {items.length ? (
        <PortfolioManager
          items={items.map((i) => ({
            id: i.id,
            url: mediaUrl(i.mediaAsset),
            type: i.mediaAsset.type,
            title: i.title ?? i.mediaAsset.title,
            description: i.description ?? i.mediaAsset.description,
            tags: i.mediaAsset.tags,
            isFeatured: i.isFeatured,
            visibility: i.mediaAsset.visibility,
            collectionId: i.collectionId,
          }))}
          collections={collections.map((c) => ({ id: c.id, title: c.title }))}
        />
      ) : (
        <EmptyState icon={Images} title={t.portfolio.empty} />
      )}
    </div>
  );
}
