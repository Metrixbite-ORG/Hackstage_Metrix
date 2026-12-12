import { notFound } from "next/navigation";
import { requireOrgMember } from "@/lib/auth/org";
import { db } from "@/lib/db";
import { t } from "@/lib/i18n";
import { roleAllows } from "@/server/permissions";
import { PageHeader } from "@/components/shared";
import { CampaignCreator } from "@/features/licensing/campaign-creator";

export default async function NewCampaignPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const { membership } = await requireOrgMember(id);
  if (!roleAllows(membership.role, "manageCampaigns")) notFound();
  const events = await db.event.findMany({ where: { organizationId: id }, select: { id: true, name: true }, orderBy: { startDate: "asc" } });
  return (
    <div className="mx-auto max-w-4xl">
      <PageHeader title={t.campaigns.new} subtitle={t.campaigns.subtitle} />
      <CampaignCreator organizationId={id} events={events} />
    </div>
  );
}
