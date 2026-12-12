"use client";
import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { OrganizationType } from "@/generated/prisma/enums";
import { labels, t } from "@/lib/i18n";
import { Button } from "@/components/ui/button";
import { Field, Input, Select, Textarea } from "@/components/ui/input";
import { createOrganization } from "@/features/account/actions";
import { AIButton, AIHint } from "@/components/ai/ai-assist";
import { AISourceNotice } from "@/features/ai/ai-source-notice";
import { aiOrgProfile } from "@/features/ai/actions";

export function CreateOrganizationForm() {
  const router = useRouter();
  const [pending, start] = useTransition();
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [name, setName] = useState("");
  const [type, setType] = useState<OrganizationType>("EVENT_ORGANIZER");
  const [city, setCity] = useState("");
  const [description, setDescription] = useState("");
  const [aiSource, setAiSource] = useState<{ source: "ai" | "fallback"; reason?: string } | null>(null);
  const [aiPending, startAI] = useTransition();

  function runAI() {
    startAI(async () => {
      const res = await aiOrgProfile({ name, typeLabel: labels.organizationType[type], city, notes: description });
      if (!res.ok) {
        toast.error(res.fieldErrors ? Object.values(res.fieldErrors)[0] : res.error);
        return;
      }
      setDescription(res.data.data.description);
      setAiSource({ source: res.data.source, reason: res.data.reason });
    });
  }

  function onSubmit(form: FormData) {
    start(async () => {
      const res = await createOrganization({
        name: String(form.get("name") ?? ""),
        type: form.get("type") as OrganizationType,
        description: String(form.get("description") ?? ""),
        city: String(form.get("city") ?? ""),
        website: String(form.get("website") ?? ""),
      });
      if (!res.ok) {
        setErrors(res.fieldErrors ?? {});
        toast.error(res.error);
        return;
      }
      toast.success(res.message);
      router.push(`/app/organizations/${res.data.id}`);
      router.refresh();
    });
  }

  return (
    <form action={onSubmit} className="flex flex-col gap-4">
      <Field label={t.organizations.name} htmlFor="name" error={errors.name}>
        <Input id="name" name="name" required minLength={2} maxLength={80} value={name} onChange={(e) => setName(e.target.value)} />
      </Field>
      <Field label={t.organizations.type} htmlFor="type" error={errors.type}>
        <Select id="type" name="type" value={type} onChange={(e) => setType(e.target.value as OrganizationType)}>
          {Object.values(OrganizationType).map((v) => (
            <option key={v} value={v}>
              {labels.organizationType[v]}
            </option>
          ))}
        </Select>
      </Field>
      <div className="grid gap-4 sm:grid-cols-2">
        <Field label={t.organizations.city} htmlFor="city">
          <Input id="city" name="city" maxLength={80} value={city} onChange={(e) => setCity(e.target.value)} />
        </Field>
        <Field label={t.organizations.website} htmlFor="website" error={errors.website}>
          <Input id="website" name="website" type="url" placeholder="https://" />
        </Field>
      </div>
      <Field label={t.organizations.description} htmlFor="description" error={errors.description}>
        <Textarea id="description" name="description" rows={4} maxLength={2000} value={description} onChange={(e) => setDescription(e.target.value)} placeholder={t.orgProfile.aiNotesPlaceholder} />
      </Field>
      <div className="-mt-2 flex flex-col items-start gap-2">
        <AIHint>{t.orgProfile.aiBody}</AIHint>
        <AIButton size="sm" pending={aiPending} disabled={name.trim().length < 2} onClick={runAI}>
          {t.orgProfile.aiGenerate}
        </AIButton>
        {aiSource && <AISourceNotice source={aiSource.source} reason={aiSource.reason} />}
      </div>
      <Button type="submit" disabled={pending} size="lg">
        {pending ? t.common.saving : t.organizations.createTitle}
      </Button>
    </form>
  );
}
