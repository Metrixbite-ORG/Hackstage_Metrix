import { requireUser } from "@/lib/auth/session";
import { t } from "@/lib/i18n";
import { OpportunityManager } from "@/features/opportunities/opportunity-manager";

export default async function MyOpportunitiesPage() {
  const user = await requireUser("/app/opportunities");
  return <OpportunityManager where={{ createdById: user.id, organizationId: null }} newHref="/app/opportunities/new" title={t.opportunities.manageTitle} />;
}
