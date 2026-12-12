import { redirect } from "next/navigation";
import { CheckCircle2, Sparkles } from "lucide-react";
import { requireUser } from "@/lib/auth/session";
import { t } from "@/lib/i18n";
import { activateTalent } from "@/features/account/actions";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/primitives";
import { PLANS } from "@/config/plans";

export default async function ActivateTalentPage() {
  const user = await requireUser("/app/talent/activate");
  if (user.talentProfile) redirect("/app/talent");
  const plan = PLANS.find((p) => p.id === "talent-free")!;
  return (
    <div className="mx-auto max-w-xl py-6">
      <Card className="overflow-hidden">
        <div className="bg-night p-8 text-white">
          <Sparkles className="size-8 text-brand-300" />
          <h1 className="mt-4 text-3xl font-extrabold tracking-tight">{t.profileEditor.activateTitle}</h1>
          <p className="mt-2 text-white/70">{t.profileEditor.activateBody}</p>
        </div>
        <div className="p-8">
          <ul className="space-y-2.5">
            {plan.features.map((f) => (
              <li key={f} className="flex items-start gap-2.5 text-sm text-ink-soft">
                <CheckCircle2 className="mt-0.5 size-4 shrink-0 text-brand-600" /> {f}
              </li>
            ))}
          </ul>
          <form action={activateTalent} className="mt-8">
            <Button type="submit" size="lg" className="w-full">
              {t.profileEditor.activateCta}
            </Button>
          </form>
        </div>
      </Card>
    </div>
  );
}
