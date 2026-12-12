import { requireUser } from "@/lib/auth/session";
import { t } from "@/lib/i18n";
import { Notice, PageHeader } from "@/components/shared";
import { SettingsForm } from "@/features/account/settings-form";

export default async function SettingsPage() {
  const user = await requireUser("/app/settings");
  return (
    <div className="mx-auto max-w-2xl space-y-6">
      <PageHeader title={t.settings.title} />
      <SettingsForm
        name={user.name}
        email={user.email}
        city={user.settings?.city ?? ""}
        notify={user.settings?.notifyNewOpportunities ?? true}
        intents={user.settings?.intents ?? []}
      />
      <Notice tone="neutral">{t.settings.privacyNote}</Notice>
    </div>
  );
}
