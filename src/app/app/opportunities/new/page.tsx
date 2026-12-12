import { requireUser } from "@/lib/auth/session";
import { t } from "@/lib/i18n";
import { PageHeader } from "@/components/shared";
import { OpportunityEditor } from "@/features/opportunities/opportunity-form";
import { emptyOpportunity } from "@/features/opportunities/defaults";
import { opportunityEditorData } from "@/features/opportunities/editor-data";

export default async function NewOpportunityPage({ searchParams }: { searchParams: Promise<{ org?: string; event?: string; title?: string; category?: string; brief?: string }> }) {
  const user = await requireUser("/app/opportunities/new");
  const sp = await searchParams;
  const data = await opportunityEditorData(user);
  // Preselect an org only if the user can publish for it; otherwise fall back to personal.
  const org = data.publishers.find((p) => p.id === sp.org)?.id ?? "";
  const initial = emptyOpportunity(org);
  if (sp.event && data.events.some((e) => e.id === sp.event)) initial.eventId = sp.event;
  if (sp.title) initial.title = sp.title.slice(0, 140);
  if (sp.category) {
    const cat = data.categories.find((c) => c.slug === sp.category);
    if (cat) initial.categoryIds = [cat.id];
  }
  return (
    <div className="mx-auto max-w-4xl">
      <PageHeader title={t.opportunities.new} subtitle={t.opportunities.aiCreatorHint} />
      <OpportunityEditor id={null} initial={initial} {...data} allowAI initialBrief={sp.brief?.slice(0, 3000)} />
    </div>
  );
}
