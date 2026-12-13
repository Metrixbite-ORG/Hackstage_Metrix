"use client";
import { useMemo, useState } from "react";
import Link from "next/link";
import { Briefcase, CalendarCheck, CalendarDays, ChevronLeft, ChevronRight } from "lucide-react";
import { t } from "@/lib/i18n";
import { cn } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/primitives";
import { todayLocal } from "@/features/talent/availability-calendar";

export type AgendaEntry = { id: string; kind: "event" | "booking" | "gig"; title: string; subtitle?: string; start: string; end: string; href: string };

const WEEKDAYS = ["L", "Ma", "Mi", "J", "V", "S", "D"];
const KIND = {
  event: { icon: CalendarDays, dot: "bg-brand-500", text: "text-brand-700" },
  booking: { icon: CalendarCheck, dot: "bg-success-600", text: "text-success-600" },
  gig: { icon: Briefcase, dot: "bg-coral-500", text: "text-coral-500" },
} as const;

const monthLabel = (y: number, m: number) => new Intl.DateTimeFormat("ro-RO", { month: "long", year: "numeric", timeZone: "UTC" }).format(new Date(Date.UTC(y, m, 1)));
const dayLabel = (d: string) => new Intl.DateTimeFormat("ro-RO", { day: "numeric", month: "long", weekday: "long", timeZone: "UTC" }).format(new Date(`${d}T12:00:00Z`));

/** Organization agenda: events, confirmed collaborations and gig dates on one month grid. */
export function OrgCalendar({ entries }: { entries: AgendaEntry[] }) {
  const today = todayLocal();
  const firstUpcoming = entries.filter((e) => e.end >= today).sort((a, b) => a.start.localeCompare(b.start))[0];
  const startDay = firstUpcoming && firstUpcoming.start > today ? firstUpcoming.start : today;
  const [cursor, setCursor] = useState({ y: Number(startDay.slice(0, 4)), m: Number(startDay.slice(5, 7)) - 1 });
  const [selected, setSelected] = useState<string | null>(null);

  const cells = useMemo(() => {
    const first = new Date(Date.UTC(cursor.y, cursor.m, 1));
    const offset = (first.getUTCDay() + 6) % 7;
    const count = new Date(Date.UTC(cursor.y, cursor.m + 1, 0)).getUTCDate();
    const out: (string | null)[] = Array.from({ length: offset }, () => null);
    for (let d = 1; d <= count; d++) out.push(new Date(Date.UTC(cursor.y, cursor.m, d)).toISOString().slice(0, 10));
    while (out.length % 7) out.push(null);
    return out;
  }, [cursor]);

  const on = (day: string) => entries.filter((e) => e.start <= day && day <= e.end);
  const monthStart = `${cursor.y}-${String(cursor.m + 1).padStart(2, "0")}-01`;
  const monthEnd = `${cursor.y}-${String(cursor.m + 1).padStart(2, "0")}-31`;
  const listed = (selected ? on(selected) : entries.filter((e) => e.start <= monthEnd && e.end >= monthStart)).sort((a, b) => a.start.localeCompare(b.start));
  const move = (delta: number) => {
    const d = new Date(Date.UTC(cursor.y, cursor.m + delta, 1));
    setCursor({ y: d.getUTCFullYear(), m: d.getUTCMonth() });
    setSelected(null);
  };

  return (
    <div className="grid grid-cols-1 gap-6 xl:grid-cols-[minmax(0,1fr)_380px]">
      <Card className="p-5">
        <div className="mb-3 flex items-center justify-between gap-2">
          <Button size="iconSm" variant="ghost" aria-label={t.calendar.prev} onClick={() => move(-1)}>
            <ChevronLeft />
          </Button>
          <p className="font-extrabold capitalize">{monthLabel(cursor.y, cursor.m)}</p>
          <Button size="iconSm" variant="ghost" aria-label={t.calendar.next} onClick={() => move(1)}>
            <ChevronRight />
          </Button>
        </div>
        <div className="grid grid-cols-7 gap-1 text-center text-[11px] font-bold text-ink-faint">
          {WEEKDAYS.map((w) => (
            <span key={w} className="py-1">
              {w}
            </span>
          ))}
        </div>
        <div className="grid grid-cols-7 gap-1" role="grid" aria-label={monthLabel(cursor.y, cursor.m)}>
          {cells.map((day, i) => {
            if (!day) return <span key={i} />;
            const items = on(day);
            const kinds = [...new Set(items.map((e) => e.kind))];
            return (
              <button
                key={day}
                type="button"
                onClick={() => setSelected(selected === day ? null : day)}
                aria-pressed={selected === day}
                aria-label={`${dayLabel(day)}${items.length ? ` - ${items.length}` : ""}`}
                className={cn(
                  "flex min-h-14 cursor-pointer flex-col items-center justify-start gap-1 rounded-lg border p-1.5 text-sm font-semibold transition-colors sm:min-h-16",
                  selected === day ? "border-brand-500 bg-brand-50" : items.length ? "border-line bg-surface hover:border-brand-200" : "border-transparent hover:bg-muted",
                  day < today && "text-ink-faint",
                  day === today && "ring-2 ring-brand-400",
                )}
              >
                {Number(day.slice(8))}
                <span className="flex gap-0.5">
                  {kinds.map((k) => (
                    <span key={k} className={cn("size-1.5 rounded-full", KIND[k].dot)} aria-hidden />
                  ))}
                </span>
              </button>
            );
          })}
        </div>
        <div className="mt-4 flex flex-wrap gap-x-4 gap-y-1.5 text-xs text-ink-muted">
          {(Object.keys(KIND) as (keyof typeof KIND)[]).map((k) => (
            <span key={k} className="inline-flex items-center gap-1.5">
              <span className={cn("size-2 rounded-full", KIND[k].dot)} /> {t.orgCalendar.kinds[k]}
            </span>
          ))}
        </div>
      </Card>

      <Card className="p-5">
        <p className="mb-3 font-extrabold first-letter:uppercase">{selected ? dayLabel(selected) : t.orgCalendar.thisMonth}</p>
        {listed.length ? (
          <ul className="divide-y divide-line">
            {listed.map((e) => {
              const K = KIND[e.kind];
              return (
                <li key={`${e.kind}-${e.id}`}>
                  <Link href={e.href} className="flex items-start gap-3 py-3 hover:opacity-80">
                    <K.icon className={cn("mt-0.5 size-4 shrink-0", K.text)} />
                    <span className="min-w-0 flex-1">
                      <span className="block truncate text-sm font-semibold">{e.title}</span>
                      <span className="block text-xs text-ink-muted">
                        {t.orgCalendar.kinds[e.kind]} · {e.start === e.end ? dayLabel(e.start) : `${dayLabel(e.start)} - ${dayLabel(e.end)}`}
                        {e.subtitle ? ` · ${e.subtitle}` : ""}
                      </span>
                    </span>
                  </Link>
                </li>
              );
            })}
          </ul>
        ) : (
          <p className="text-sm text-ink-muted">{t.orgCalendar.empty}</p>
        )}
      </Card>
    </div>
  );
}
