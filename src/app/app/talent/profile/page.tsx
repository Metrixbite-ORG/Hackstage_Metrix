import Link from "next/link";
import { ExternalLink, Save } from "lucide-react";
import { requireTalent } from "@/lib/auth/talent";
import { db } from "@/lib/db";
import { t } from "@/lib/i18n";
import { mediaUrl } from "@/server/storage/urls";
import { profileCompleteness } from "@/server/services/profile-completeness";
import { PageHeader, Notice } from "@/components/shared";
import { Button } from "@/components/ui/button";
import { ProfileEditor } from "@/features/talent/profile-editor";
import { PublishToggle } from "@/features/talent/publish-toggle";
import { CompletenessCard } from "@/features/talent/completeness-card";

export default async function ProfileEditorPage({ searchParams }: { searchParams: Promise<{ welcome?: string }> }) {
  const { profile, user } = await requireTalent("/app/talent/profile");
  const { welcome } = await searchParams;
  const [full, categories, skills, images, completeness] = await Promise.all([
    db.talentProfile.findUniqueOrThrow({
      where: { id: profile.id },
      include: { categories: true, skills: true },
    }),
    db.category.findMany({ orderBy: [{ sortOrder: "asc" }, { name: "asc" }] }),
    db.skill.findMany({ orderBy: { name: "asc" } }),
    db.mediaAsset.findMany({ where: { ownerId: user.id, type: "IMAGE" }, orderBy: { createdAt: "desc" }, take: 40 }),
    profileCompleteness(profile.id),
  ]);

  return (
    <div>
      <PageHeader
        title={t.profileEditor.title}
        subtitle={t.profileEditor.subtitle}
        actions={
          <>
            <Button asChild variant="secondary">
              <Link href={`/talent/${profile.slug}`}>
                <ExternalLink /> {t.profileEditor.preview}
              </Link>
            </Button>
            <PublishToggle published={profile.isPublished} />
            <Button type="submit" form="profile-form">
              <Save /> {t.common.save}
            </Button>
          </>
        }
      />
      {welcome && (
        <Notice tone="ai" className="mb-6">
          {t.profileEditor.activated} {t.studio.profileBuilderHint}{" "}
          <Link href="/app/talent/ai-studio" className="font-semibold underline">
            {t.studio.profileBuilder}
          </Link>
        </Notice>
      )}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-[1fr_300px]">
        <ProfileEditor
          profile={{
            displayName: full.displayName,
            slug: full.slug,
            headline: full.headline ?? "",
            bio: full.bio ?? "",
            city: full.city ?? "",
            experienceYears: full.experienceYears,
            achievements: full.achievements ?? "",
            collaborations: full.collaborations ?? "",
            languages: full.languages,
            website: full.website ?? "",
            instagram: full.instagram ?? "",
            youtube: full.youtube ?? "",
            remoteAvailable: full.remoteAvailable,
            travelAvailable: full.travelAvailable,
            availabilityNote: full.availabilityNote ?? "",
            preferredOpportunityTypes: full.preferredOpportunityTypes,
            showCity: full.showCity,
            showSocialLinks: full.showSocialLinks,
            showExperience: full.showExperience,
            categoryIds: full.categories.map((c) => c.categoryId),
            skillIds: full.skills.map((s) => s.skillId),
            avatarUrl: full.avatarUrl,
            coverUrl: full.coverUrl,
          }}
          categories={categories.map((c) => ({ id: c.id, slug: c.slug, name: c.name, kind: c.kind, parentId: c.parentId }))}
          skills={skills.map((s) => ({ id: s.id, name: s.name, categoryId: s.categoryId }))}
          images={images.map((m) => ({ id: m.id, url: mediaUrl(m), title: m.title }))}
        />
        <div className="space-y-4">
          <CompletenessCard {...completeness} />
          <Notice tone="neutral">{t.settings.privacyNote}</Notice>
        </div>
      </div>
    </div>
  );
}
