import { notFound } from "next/navigation";
import { requireUser } from "@/lib/auth/session";
import { db } from "@/lib/db";
import { t } from "@/lib/i18n";
import { toDateInput, toMajor } from "@/lib/format";
import { assertCanManageOpportunity } from "@/server/permissions";
import { PageHeader } from "@/components/shared";
import { OpportunityEditor } from "@/features/opportunities/opportunity-form";
import { opportunityEditorData } from "@/features/opportunities/editor-data";

export default async function EditOpportunityPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const user = await requireUser(`/app/opportunities/${id}/edit`);
  try {
    await assertCanManageOpportunity(user.id, id);
  } catch {
    notFound();
  }
  const [o, data] = await Promise.all([
    db.opportunity.findUniqueOrThrow({ where: { id }, include: { categories: true, skills: true } }),
    opportunityEditorData(user),
  ]);
  const money = (v: number | null) => (v == null ? "" : String(toMajor(v)));
  return (
    <div className="mx-auto max-w-4xl">
      <PageHeader title={t.common.edit} subtitle={o.title} />
      <OpportunityEditor
        id={o.id}
        allowAI={false}
        initial={{
          organizationId: o.organizationId ?? "",
          eventId: o.eventId ?? "",
          title: o.title,
          description: o.description,
          type: o.type,
          workMode: o.workMode,
          city: o.city ?? "",
          startDate: toDateInput(o.startDate),
          endDate: toDateInput(o.endDate),
          durationText: o.durationText ?? "",
          recurrence: o.recurrence ?? "",
          artistsNeeded: o.artistsNeeded,
          applicationDeadline: toDateInput(o.applicationDeadline),
          budgetType: o.budgetType,
          budgetMin: money(o.budgetMinMinor),
          budgetMax: money(o.budgetMaxMinor),
          requirements: o.requirements ?? "",
          applicationInstructions: o.applicationInstructions ?? "",
          categoryIds: o.categories.map((c) => c.categoryId),
          skillIds: o.skills.map((s) => s.skillId),
        }}
        {...data}
      />
    </div>
  );
}
