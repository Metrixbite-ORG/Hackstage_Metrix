import { requireUser } from "@/lib/auth/session";
import { t } from "@/lib/i18n";
import { getTaxonomy } from "@/server/services/talent-queries";
import { OnboardingForm } from "@/features/account/onboarding-form";

export default async function OnboardingPage() {
  const user = await requireUser("/app/onboarding");
  const { top, genres } = await getTaxonomy();
  return (
    <div className="mx-auto max-w-2xl py-6">
      <h1 className="text-3xl font-extrabold tracking-tight">{t.onboarding.title}</h1>
      <p className="mt-2 text-ink-muted">{t.onboarding.subtitle}</p>
      <OnboardingForm
        initial={user.settings?.intents ?? []}
        initialInterests={user.settings?.interests ?? []}
        categories={top.map((c) => ({ slug: c.slug, name: c.name }))}
        genres={genres.map((c) => ({ slug: c.slug, name: c.name }))}
      />
    </div>
  );
}
