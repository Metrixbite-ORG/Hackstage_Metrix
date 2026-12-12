"use client";
import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { Plus } from "lucide-react";
import { toast } from "sonner";
import { labels, t } from "@/lib/i18n";
import { Button } from "@/components/ui/button";
import { Field, Input, Select, Textarea } from "@/components/ui/input";
import { Dialog, DialogContent, DialogTrigger } from "@/components/ui/overlays";
import { createEvent } from "./actions";

export function CreateEventDialog({ organizationId }: { organizationId: string }) {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [pending, start] = useTransition();
  const [errors, setErrors] = useState<Record<string, string>>({});
  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        <Button>
          <Plus /> {t.events.new}
        </Button>
      </DialogTrigger>
      <DialogContent title={t.events.new} className="max-w-xl">
        <form
          className="flex flex-col gap-4"
          action={(form) =>
            start(async () => {
              const s = (k: string) => String(form.get(k) ?? "");
              const res = await createEvent({
                organizationId,
                name: s("name"),
                description: s("description"),
                eventType: s("eventType"),
                startDate: s("startDate") || undefined,
                endDate: s("endDate") || undefined,
                city: s("city"),
                venue: s("venue"),
                audienceSize: s("audienceSize"),
                budgetRon: s("budgetRon"),
                visibility: s("visibility") as "PUBLIC" | "PRIVATE",
              });
              if (!res.ok) {
                setErrors(res.fieldErrors ?? {});
                toast.error(res.error);
                return;
              }
              toast.success(res.message);
              setOpen(false);
              router.push(`/app/organizations/${organizationId}/events/${res.data.id}`);
            })
          }
        >
          <Field label={t.events.name} htmlFor="name" error={errors.name}>
            <Input id="name" name="name" required maxLength={140} />
          </Field>
          <div className="grid gap-4 sm:grid-cols-2">
            <Field label={t.events.eventType} htmlFor="eventType">
              <Input id="eventType" name="eventType" maxLength={80} placeholder={t.events.eventTypePlaceholder} />
            </Field>
            <Field label={t.events.visibility} htmlFor="visibility">
              <Select id="visibility" name="visibility" defaultValue="PRIVATE">
                <option value="PRIVATE">{labels.visibility.PRIVATE}</option>
                <option value="PUBLIC">{labels.visibility.PUBLIC}</option>
              </Select>
            </Field>
            <Field label={t.events.startDate} htmlFor="startDate">
              <Input id="startDate" name="startDate" type="date" />
            </Field>
            <Field label={t.events.endDate} htmlFor="endDate">
              <Input id="endDate" name="endDate" type="date" />
            </Field>
            <Field label={t.events.city} htmlFor="city">
              <Input id="city" name="city" maxLength={80} />
            </Field>
            <Field label={t.events.venue} htmlFor="venue">
              <Input id="venue" name="venue" maxLength={140} />
            </Field>
            <Field label={t.events.audience} htmlFor="audienceSize">
              <Input id="audienceSize" name="audienceSize" type="number" min={0} />
            </Field>
            <Field label={t.events.budget} htmlFor="budgetRon" error={errors.budgetRon}>
              <Input id="budgetRon" name="budgetRon" type="number" min={0} step="any" />
            </Field>
          </div>
          <Field label={t.events.description} htmlFor="description">
            <Textarea id="description" name="description" rows={3} maxLength={4000} />
          </Field>
          <Button type="submit" disabled={pending}>
            {pending ? t.common.saving : t.common.create}
          </Button>
        </form>
      </DialogContent>
    </Dialog>
  );
}
