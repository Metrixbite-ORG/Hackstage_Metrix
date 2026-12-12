"use client";
import { useState, useTransition } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { CalendarPlus } from "lucide-react";
import { toast } from "sonner";
import { t } from "@/lib/i18n";
import { Button, type ButtonProps } from "@/components/ui/button";
import { Field, Input, Select, Textarea } from "@/components/ui/input";
import { Dialog, DialogContent, DialogTrigger } from "@/components/ui/overlays";
import { requestBooking } from "./actions";

export function BookingRequestDialog({
  talentProfileId,
  talentName,
  services,
  organizations,
  defaultServiceId,
  signedIn,
  loginNext,
  label = t.talent.book,
  variant = "primary",
  applicationId,
  className,
  unavailable = [],
}: {
  talentProfileId: string;
  talentName: string;
  services: { id: string; title: string }[];
  organizations: { id: string; name: string }[];
  defaultServiceId?: string;
  signedIn: boolean;
  loginNext: string;
  label?: string;
  variant?: ButtonProps["variant"];
  applicationId?: string;
  className?: string;
  /** Public calendar data ("YYYY-MM-DD" ranges) used for an early, non-blocking warning. The server re-checks on confirmation. */
  unavailable?: { start: string; end: string }[];
}) {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [date, setDate] = useState("");
  const clash = !!date && unavailable.some((r) => r.start <= date && date <= r.end);
  const [pending, start] = useTransition();
  const [errors, setErrors] = useState<Record<string, string>>({});

  if (!signedIn) {
    return (
      <Button asChild variant={variant} className={className}>
        <Link href={`/login?next=${encodeURIComponent(loginNext)}`}>
          <CalendarPlus /> {label}
        </Link>
      </Button>
    );
  }

  function onSubmit(form: FormData) {
    start(async () => {
      const res = await requestBooking({
        talentProfileId,
        applicationId,
        serviceId: (form.get("serviceId") as string) || undefined,
        organizationId: (form.get("organizationId") as string) || undefined,
        eventDate: (form.get("eventDate") as string) || undefined,
        city: (form.get("city") as string) || undefined,
        requirements: (form.get("requirements") as string) ?? "",
        budgetRon: (form.get("budgetRon") as string) || undefined,
      });
      if (!res.ok) {
        setErrors(res.fieldErrors ?? {});
        toast.error(res.error);
        return;
      }
      toast.success(res.message);
      setOpen(false);
      router.push(`/app/bookings/${res.data.id}`);
    });
  }

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        <Button variant={variant} className={className}>
          <CalendarPlus /> {label}
        </Button>
      </DialogTrigger>
      <DialogContent title={`${t.bookings.requestTitle} · ${talentName}`} description={t.bookings.requestHint}>
        <form action={onSubmit} className="flex flex-col gap-4">
          {services.length > 0 && (
            <Field label={t.bookings.service} htmlFor="serviceId">
              <Select id="serviceId" name="serviceId" defaultValue={defaultServiceId ?? ""}>
                <option value="">{t.bookings.noService}</option>
                {services.map((s) => (
                  <option key={s.id} value={s.id}>
                    {s.title}
                  </option>
                ))}
              </Select>
            </Field>
          )}
          {organizations.length > 0 && (
            <Field label={t.bookings.onBehalf} htmlFor="organizationId">
              <Select id="organizationId" name="organizationId" defaultValue="">
                <option value="">{t.opportunities.personal}</option>
                {organizations.map((o) => (
                  <option key={o.id} value={o.id}>
                    {o.name}
                  </option>
                ))}
              </Select>
            </Field>
          )}
          <div className="grid gap-4 sm:grid-cols-2">
            <Field label={t.bookings.eventDate} htmlFor="eventDate">
              <Input id="eventDate" name="eventDate" type="date" min={new Date().toISOString().slice(0, 10)} value={date} onChange={(e) => setDate(e.target.value)} />
            </Field>
            <Field label={t.bookings.city} htmlFor="city">
              <Input id="city" name="city" maxLength={120} />
            </Field>
          </div>
          {clash ? (
            <p role="alert" className="-mt-2 rounded-lg bg-warning-50 px-3 py-2 text-xs font-semibold text-warning-600">
              {t.calendar.dateClash}
            </p>
          ) : (
            unavailable.length > 0 && <p className="-mt-2 text-xs text-ink-muted">{t.calendar.requestHint}</p>
          )}
          <Field label={t.bookings.requirements} htmlFor="requirements" error={errors.requirements}>
            <Textarea id="requirements" name="requirements" required minLength={15} maxLength={3000} placeholder={t.bookings.requirementsPlaceholder} rows={4} />
          </Field>
          <Field label={t.bookings.budget} htmlFor="budgetRon" error={errors.budgetRon}>
            <Input id="budgetRon" name="budgetRon" type="number" min={1} step="any" />
          </Field>
          <Button type="submit" disabled={pending}>
            {pending ? t.common.loading : t.bookings.submit}
          </Button>
        </form>
      </DialogContent>
    </Dialog>
  );
}
