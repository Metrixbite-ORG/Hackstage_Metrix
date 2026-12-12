import { Sparkles } from "lucide-react";
import { requireTalent } from "@/lib/auth/talent";
import { db } from "@/lib/db";
import { t } from "@/lib/i18n";
import { mediaUrl } from "@/server/storage/urls";
import { isAIConfigured } from "@/server/ai/provider";
import { Notice, PageHeader } from "@/components/shared";
import { Badge } from "@/components/ui/primitives";
import { AIStudio } from "@/features/ai/studio";
import { AIBanner } from "@/components/ai/ai-banner";

export default async function AIStudioPage() {
  const { profile, user } = await requireTalent("/app/talent/ai-studio");
  const [images, items] = await Promise.all([
    db.mediaAsset.findMany({ where: { ownerId: user.id, type: "IMAGE" }, orderBy: { createdAt: "desc" }, take: 20 }),
    db.portfolioItem.findMany({
      where: { talentProfileId: profile.id, mediaAsset: { type: "IMAGE" } },
      orderBy: { sortOrder: "asc" },
      include: { mediaAsset: true },
      take: 40,
    }),
  ]);
  const configured = isAIConfigured();
  return (
    <div>
      <PageHeader
        title={t.studio.title}
        subtitle={t.studio.subtitle}
        eyebrow={
          <Badge tone="brand">
            <Sparkles /> AI
          </Badge>
        }
      />
      {!configured && (
        <Notice tone="warning" className="mb-6">
          {t.ai.fallbackNotice}
        </Notice>
      )}
      <AIBanner title={t.aiEntry.showcaseTitle} body={t.aiEntry.showcaseBody} href="/app/talent/showcase" cta={t.aiEntry.showcaseCta} className="mb-6" />
      <AIStudio
        images={images.map((m) => ({ id: m.id, url: mediaUrl(m) }))}
        items={items.map((i) => ({ id: i.id, title: i.title ?? i.mediaAsset.title, url: mediaUrl(i.mediaAsset) }))}
      />
    </div>
  );
}
