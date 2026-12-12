import { requireUser } from "@/lib/auth/session";
import { t } from "@/lib/i18n";
import { PageHeader } from "@/components/shared";
import { Card } from "@/components/ui/primitives";
import { CreateOrganizationForm } from "@/features/organizations/create-organization-form";

export default async function NewOrganizationPage() {
  await requireUser("/app/organizations/new");
  return (
    <div className="mx-auto max-w-2xl">
      <PageHeader title={t.organizations.createTitle} subtitle={t.organizations.createSubtitle} />
      <Card className="p-6">
        <CreateOrganizationForm />
      </Card>
    </div>
  );
}
