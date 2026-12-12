import { notFound } from "next/navigation";
import { requireTalent } from "@/lib/auth/talent";
import { db } from "@/lib/db";
import { t } from "@/lib/i18n";
import { toMajor } from "@/lib/format";
import { PageHeader } from "@/components/shared";
import { Card } from "@/components/ui/primitives";
import { ServiceForm } from "@/features/services/service-form";
import { serviceFormData } from "@/features/services/service-form-data";

export default async function EditServicePage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const { user, profile } = await requireTalent(`/app/talent/services/${id}`);
  // Ownership enforced in the query: other users' services resolve to 404.
  const service = await db.service.findFirst({ where: { id, talentProfileId: profile.id } });
  if (!service) notFound();
  const data = await serviceFormData(user.id);
  return (
    <div className="mx-auto max-w-3xl">
      <PageHeader title={t.services.edit} />
      <Card className="p-6">
        <ServiceForm
          id={service.id}
          initial={{
            title: service.title,
            description: service.description,
            categoryId: service.categoryId ?? "",
            pricingType: service.pricingType,
            basePriceRon: toMajor(service.basePriceMinor) ?? null,
            durationText: service.durationText ?? "",
            deliverables: service.deliverables.join("\n"),
            locationNote: service.locationNote ?? "",
            remoteAvailable: service.remoteAvailable,
            cancellationTerms: service.cancellationTerms ?? "",
            coverUrl: service.coverUrl,
            status: service.status,
          }}
          {...data}
        />
      </Card>
    </div>
  );
}
