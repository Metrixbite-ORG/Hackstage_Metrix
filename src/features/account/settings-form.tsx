"use client";
import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { ONBOARDING_INTENTS, type OnboardingIntent } from "@/config/onboarding";
import { t } from "@/lib/i18n";
import { Button } from "@/components/ui/button";
import { Checkbox, Field, Input } from "@/components/ui/input";
import { Card } from "@/components/ui/primitives";
import { updateSettings } from "./actions";

export function SettingsForm({ name, email, city, notify, intents }: { name: string; email: string; city: string; notify: boolean; intents: string[] }) {
  const router = useRouter();
  const [pending, start] = useTransition();
  const [selected, setSelected] = useState<OnboardingIntent[]>(intents.filter((i): i is OnboardingIntent => (ONBOARDING_INTENTS as readonly string[]).includes(i)));
  return (
    <form
      className="space-y-6"
      action={(form) =>
        start(async () => {
          const res = await updateSettings({
            name: String(form.get("name") ?? ""),
            city: String(form.get("city") ?? ""),
            notifyNewOpportunities: form.get("notify") === "on",
            intents: selected,
          });
          if (res.ok) toast.success(res.message);
          else toast.error(res.error);
          router.refresh();
        })
      }
    >
      <Card className="space-y-4 p-6">
        <h2 className="font-bold">{t.settings.profile}</h2>
        <Field label={t.auth.name} htmlFor="name">
          <Input id="name" name="name" defaultValue={name} required maxLength={80} />
        </Field>
        <Field label={t.auth.email} htmlFor="email">
          <Input id="email" value={email} disabled readOnly />
        </Field>
        <Field label={t.profileEditor.city} htmlFor="city">
          <Input id="city" name="city" defaultValue={city} maxLength={80} />
        </Field>
      </Card>
      <Card className="space-y-3 p-6">
        <h2 className="font-bold">{t.settings.intents}</h2>
        <div className="grid gap-2 sm:grid-cols-2">
          {ONBOARDING_INTENTS.map((i) => (
            <Checkbox
              key={i}
              label={t.onboarding.intents[i]}
              checked={selected.includes(i)}
              onChange={() => setSelected((s) => (s.includes(i) ? s.filter((x) => x !== i) : [...s, i]))}
            />
          ))}
        </div>
      </Card>
      <Card className="space-y-3 p-6">
        <h2 className="font-bold">{t.settings.notifications}</h2>
        <Checkbox name="notify" defaultChecked={notify} label={t.settings.notifyNewOpportunities} />
      </Card>
      <div className="flex justify-end">
        <Button type="submit" disabled={pending}>
          {pending ? t.common.saving : t.common.save}
        </Button>
      </div>
    </form>
  );
}
