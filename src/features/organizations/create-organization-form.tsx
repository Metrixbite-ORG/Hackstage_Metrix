"use client";
import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { OrganizationType } from "@/generated/prisma/enums";
import { labels, t } from "@/lib/i18n";
import { Button } from "@/components/ui/button";
import { Field, Input, Select, Textarea } from "@/components/ui/input";
import { createOrganization } from "@/features/account/actions";

export function CreateOrganizationForm() {
  const router = useRouter();
  const [pending, start] = useTransition();
  const [errors, setErrors] = useState<Record<string, string>>({});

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
        <Input id="name" name="name" required minLength={2} maxLength={80} />
      </Field>
      <Field label={t.organizations.type} htmlFor="type" error={errors.type}>
        <Select id="type" name="type" defaultValue="EVENT_ORGANIZER">
          {Object.values(OrganizationType).map((v) => (
            <option key={v} value={v}>
              {labels.organizationType[v]}
            </option>
          ))}
        </Select>
      </Field>
      <div className="grid gap-4 sm:grid-cols-2">
        <Field label={t.organizations.city} htmlFor="city">
          <Input id="city" name="city" maxLength={80} />
        </Field>
        <Field label={t.organizations.website} htmlFor="website" error={errors.website}>
          <Input id="website" name="website" type="url" placeholder="https://" />
        </Field>
      </div>
      <Field label={t.organizations.description} htmlFor="description" error={errors.description}>
        <Textarea id="description" name="description" rows={4} maxLength={2000} />
      </Field>
      <Button type="submit" disabled={pending} size="lg">
        {pending ? t.common.saving : t.organizations.createTitle}
      </Button>
    </form>
  );
}
