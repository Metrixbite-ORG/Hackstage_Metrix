import Link from "next/link";
import { ExternalLink } from "lucide-react";
import { requireTalent } from "@/lib/auth/talent";
import { db } from "@/lib/db";
import { t } from "@/lib/i18n";
import { mediaUrl } from "@/server/storage/urls";
import { parseShowcaseSlides } from "@/server/services/showcase";
import { PageHeader } from "@/components/shared";
import { Button } from "@/components/ui/button";
import { ShowcaseEditor } from "@/features/talent/showcase-editor";

export default async function ShowcasePage() {
  const { profile } = await requireTalent("/app/talent/showcase");
  const [full, items] = await Promise.all([
    db.talentProfile.findUniqueOrThrow({ where: { id: profile.id }, select: { showcaseEnabled: true, showcaseTitle: true, showcaseSlides: true, accentTheme: true, displayName: true, highlights: true } }),
    db.portfolioItem.findMany({
      where: { talentProfileId: profile.id, isPublished: true, mediaAsset: { visibility: "PUBLIC", type: { in: ["IMAGE", "VIDEO"] } } },
      orderBy: [{ isFeatured: "desc" }, { sortOrder: "asc" }],
      include: { mediaAsset: true },
    }),
  ]);
  return (
    <div>
      <PageHeader
        title={t.showcase.title}
        subtitle={t.showcase.subtitle}
        actions={
          <Button asChild variant="secondary">
            <Link href={`/talent/${profile.slug}`}>
              <ExternalLink /> {t.profileEditor.preview}
            </Link>
          </Button>
        }
      />
      <ShowcaseEditor
        displayName={full.displayName}
        items={items.map((i) => ({ id: i.id, url: mediaUrl(i.mediaAsset), type: i.mediaAsset.type === "VIDEO" ? "VIDEO" : "IMAGE", title: i.title ?? i.mediaAsset.title }))}
        initial={{ enabled: full.showcaseEnabled, title: full.showcaseTitle ?? "", slides: parseShowcaseSlides(full.showcaseSlides), accentTheme: full.accentTheme, highlights: full.highlights }}
      />
    </div>
  );
}
