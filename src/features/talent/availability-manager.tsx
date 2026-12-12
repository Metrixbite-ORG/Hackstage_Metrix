"use client";
import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { CalendarX, Trash2 } from "lucide-react";
import { toast } from "sonner";
import { t } from "@/lib/i18n";
import { formatDate } from "@/lib/format";
import { Button } from "@/components/ui/button";
import { Field, Input } from "@/components/ui/input";
import { Card } from "@/components/ui/primitives";
import { addUnavailablePeriod, removeUnavailablePeriod } from "./availability-actions";

export function AvailabilityManager({ periods }: { periods: { id: string; startDate: Date; endDate: Date; note: string | null }[] }) {
  const router = useRouter();
  const [pending, start] = useTransition();
  const today = new Date().toISOString().slice(0, 10);
  const [range, setRange] = useState({ start: today, end: today, note: "" });

  return (
    <div className="space-y-4">
      <Card className="p-5">
        <p className="mb-3 font-bold">{t.availability.add}</p>
        <div className="grid gap-3 sm:grid-cols-[1fr_1fr_2fr_auto] sm:items-end">
          <Field label={t.availability.start} htmlFor="av-start">
            <Input id="av-start" type="date" min={today} value={range.start} onChange={(e) => setRange({ ...range, start: e.target.value })} />
          </Field>
          <Field label={t.availability.end} htmlFor="av-end">
            <Input id="av-end" type="date" min={range.start} value={range.end} onChange={(e) => setRange({ ...range, end: e.target.value })} />
          </Field>
          <Field label={t.availability.note} htmlFor="av-note">
            <Input id="av-note" value={range.note} onChange={(e) => setRange({ ...range, note: e.target.value })} maxLength={200} />
          </Field>
          <Button
            disabled={pending}
            onClick={() =>
              start(async () => {
                const res = await addUnavailablePeriod(range);
                if (res.ok) toast.success(res.message);
                else toast.error(res.error);
                router.refresh();
              })
            }
          >
            <CalendarX /> {t.common.save}
          </Button>
        </div>
      </Card>
      {periods.length ? (
        <Card className="divide-y divide-line">
          {periods.map((p) => (
            <div key={p.id} className="flex items-center gap-3 p-4">
              <CalendarX className="size-5 text-coral-500" />
              <div className="min-w-0 flex-1">
                <p className="font-semibold">
                  {formatDate(p.startDate)} - {formatDate(p.endDate)}
                </p>
                {p.note && <p className="text-sm text-ink-muted">{p.note}</p>}
              </div>
              <Button
                size="iconSm"
                variant="ghost"
                aria-label={t.availability.remove}
                disabled={pending}
                onClick={() =>
                  start(async () => {
                    await removeUnavailablePeriod(p.id);
                    router.refresh();
                  })
                }
              >
                <Trash2 className="text-danger-600" />
              </Button>
            </div>
          ))}
        </Card>
      ) : (
        <p className="text-sm text-ink-muted">{t.availability.empty}</p>
      )}
    </div>
  );
}
