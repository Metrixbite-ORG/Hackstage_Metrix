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
  const rows = await db.event.findMany({ where: { organizationId: id }, select: { id: true, name: true, startDate: true }, orderBy: { startDate: "asc" } });
  // Upcoming events first (soonest first), then past ones (most recent first): the form preselects the first.
  const now = new Date();
  const upcoming = rows.filter((e) => !e.startDate || e.startDate >= now);
  const past = rows.filter((e) => e.startDate && e.startDate < now).reverse();
  const events = [...upcoming, ...past].map(({ id: eventId, name }) => ({ id: eventId, name }));
  return (
    <div className="mx-auto max-w-4xl">
      <PageHeader title={t.campaigns.new} subtitle={t.campaigns.subtitle} />
      <CampaignCreator organizationId={id} events={events} />
    </div>
  );
}
