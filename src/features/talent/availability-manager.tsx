"use client";
import { useRef, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { CalendarX, MousePointerClick, Trash2 } from "lucide-react";
import { toast } from "sonner";
import { t } from "@/lib/i18n";
import { formatDate } from "@/lib/format";
import { Button } from "@/components/ui/button";
import { Field, Input } from "@/components/ui/input";
import { Card } from "@/components/ui/primitives";
import { addUnavailablePeriod, removeUnavailablePeriod } from "./availability-actions";
import { AvailabilityCalendar, todayLocal, toDay, type CalendarBooking } from "./availability-calendar";

// Periods are whole UTC days; format the day itself so the local timezone never shifts it.
const formatDay = (day: string) => formatDate(new Date(`${day}T12:00:00Z`));

type Period = { id: string; startDate: Date; endDate: Date; note: string | null };

/** Artist calendar: pick days on the grid (or type dates), mark them unavailable, remove periods. */
export function AvailabilityManager({ periods, bookings }: { periods: Period[]; bookings: CalendarBooking[] }) {
  const router = useRouter();
  const [pending, start] = useTransition();
  const today = todayLocal();
  const [range, setRange] = useState({ start: today, end: today, note: "" });
  const [focused, setFocused] = useState<string | null>(null);
  const blocks = periods.map((p) => ({ id: p.id, start: toDay(p.startDate), end: toDay(p.endDate), note: p.note }));

  const startRef = useRef<HTMLInputElement>(null);
  const endRef = useRef<HTMLInputElement>(null);
  const noteRef = useRef<HTMLInputElement>(null);

  function save() {
    // Read the inputs themselves: values typed before hydration never reached React state.
    const input = { start: startRef.current?.value || range.start, end: endRef.current?.value || range.end, note: noteRef.current?.value ?? range.note };
    start(async () => {
      const res = await addUnavailablePeriod(input);
      if (res.ok) {
        toast.success(res.message);
        setRange({ start: input.end, end: input.end, note: "" });
      } else toast.error(res.error);
      router.refresh();
    });
  }

  function remove(id: string) {
    start(async () => {
      await removeUnavailablePeriod(id);
      setFocused(null);
      router.refresh();
    });
  }

  return (
    <div className="grid grid-cols-1 gap-6 xl:grid-cols-[minmax(0,1fr)_340px]">
      <Card className="p-5">
        <p className="mb-1 flex items-center gap-2 text-sm text-ink-muted">
          <MousePointerClick className="size-4 text-brand-600" /> {t.calendar.howTo}
        </p>
        <AvailabilityCalendar
          blocks={blocks}
          bookings={bookings}
          selectable
          selection={range}
          onSelect={(r) => setRange({ ...range, ...r })}
          onBlockClick={(b) => b.id && setFocused(b.id)}
        />
      </Card>

      <div className="space-y-4">
        <Card className="space-y-3 p-5">
          <p className="font-bold">{t.availability.add}</p>
          <div className="grid grid-cols-2 gap-3">
            <Field label={t.availability.start} htmlFor="av-start">
              <Input ref={startRef} id="av-start" type="date" min={today} value={range.start} onChange={(e) => setRange({ ...range, start: e.target.value, end: e.target.value > range.end ? e.target.value : range.end })} />
            </Field>
            <Field label={t.availability.end} htmlFor="av-end">
              <Input ref={endRef} id="av-end" type="date" min={range.start} value={range.end} onChange={(e) => setRange({ ...range, end: e.target.value })} />
            </Field>
          </div>
          <Field label={t.availability.note} htmlFor="av-note">
            <Input ref={noteRef} id="av-note" value={range.note} onChange={(e) => setRange({ ...range, note: e.target.value })} maxLength={200} placeholder={t.calendar.notePlaceholder} />
          </Field>
          <Button className="w-full" disabled={pending} onClick={save}>
            <CalendarX /> {t.calendar.savePeriod}
          </Button>
        </Card>

        <Card className="p-5">
          <p className="mb-2 font-bold">{t.calendar.blockedList}</p>
          {periods.length ? (
            <ul className="divide-y divide-line">
              {periods.map((p) => (
                <li key={p.id} className={`flex items-center gap-3 py-3 ${focused === p.id ? "rounded-lg bg-coral-100/50 px-2" : ""}`}>
                  <CalendarX className="size-5 shrink-0 text-coral-500" />
                  <div className="min-w-0 flex-1">
                    <p className="text-sm font-semibold">
                      {formatDay(toDay(p.startDate))} - {formatDay(toDay(p.endDate))}
                    </p>
                    {p.note && <p className="truncate text-xs text-ink-muted">{p.note}</p>}
                  </div>
                  <Button size="iconSm" variant="ghost" aria-label={t.availability.remove} disabled={pending} onClick={() => remove(p.id)}>
                    <Trash2 className="text-danger-600" />
                  </Button>
                </li>
              ))}
            </ul>
          ) : (
            <p className="text-sm text-ink-muted">{t.availability.empty}</p>
          )}
        </Card>
      </div>
    </div>
  );
}
