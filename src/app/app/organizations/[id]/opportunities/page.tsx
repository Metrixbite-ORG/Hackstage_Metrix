import { requireOrgMember } from "@/lib/auth/org";
import { t } from "@/lib/i18n";
import { OpportunityManager } from "@/features/opportunities/opportunity-manager";

export default async function OrgOpportunitiesPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const { organization } = await requireOrgMember(id);
  return (
    <OpportunityManager
      where={{ organizationId: id }}
      newHref={`/app/opportunities/new?org=${id}`}
      title={`${t.opportunities.title} · ${organization.name}`}
    />
  );
}
