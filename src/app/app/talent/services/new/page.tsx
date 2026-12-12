import { requireTalent } from "@/lib/auth/talent";
import { t } from "@/lib/i18n";
import { PageHeader } from "@/components/shared";
import { Card } from "@/components/ui/primitives";
import { ServiceForm } from "@/features/services/service-form";
import { emptyService } from "@/features/services/defaults";
import { serviceFormData } from "@/features/services/service-form-data";

export default async function NewServicePage() {
  const { user } = await requireTalent("/app/talent/services/new");
  const data = await serviceFormData(user.id);
  return (
    <div className="mx-auto max-w-3xl">
      <PageHeader title={t.services.new} subtitle={t.services.subtitle} />
      <Card className="p-6">
        <ServiceForm id={null} initial={emptyService} {...data} />
      </Card>
    </div>
  );
}
