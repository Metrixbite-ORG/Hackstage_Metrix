import Link from "next/link";
import { ExternalLink } from "lucide-react";
import { requireOrgMember } from "@/lib/auth/org";
import { db } from "@/lib/db";
import { t } from "@/lib/i18n";
import { roleAllows } from "@/server/permissions";
import { mediaUrl } from "@/server/storage/urls";
import { Notice, PageHeader } from "@/components/shared";
import { Button } from "@/components/ui/button";
import { OrgProfileEditor } from "@/features/organizations/org-profile-editor";

export default async function OrgProfilePage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const { organization, membership, user } = await requireOrgMember(id);
  const canEdit = roleAllows(membership.role, "manageOrganization");
  const images = canEdit ? await db.mediaAsset.findMany({ where: { ownerId: user.id, type: "IMAGE", visibility: "PUBLIC" }, orderBy: { createdAt: "desc" }, take: 40 }) : [];
  return (
    <div>
      <PageHeader
        title={t.orgProfile.title}
        subtitle={t.orgProfile.subtitle}
        actions={
          <Button asChild variant="secondary">
            <Link href={`/organizations/${organization.slug}`}>
              <ExternalLink /> {t.organizations.publicPage}
            </Link>
          </Button>
        }
      />
      {canEdit ? (
        <OrgProfileEditor
          org={{
            id: organization.id,
            name: organization.name,
            type: organization.type,
            description: organization.description ?? "",
            city: organization.city ?? "",
            website: organization.website ?? "",
            logoUrl: organization.logoUrl,
            coverUrl: organization.coverUrl,
          }}
          images={images.map((m) => ({ id: m.id, url: mediaUrl(m), title: m.title }))}
        />
      ) : (
        <Notice tone="neutral">{t.orgProfile.readOnly}</Notice>
      )}
    </div>
  );
}
