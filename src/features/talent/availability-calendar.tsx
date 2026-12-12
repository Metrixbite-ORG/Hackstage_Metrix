"use client";
import { useMemo, useState } from "react";
import { ChevronLeft, ChevronRight } from "lucide-react";
import { t } from "@/lib/i18n";
import { cn } from "@/lib/utils";
import { Button } from "@/components/ui/button";

/** Calendar days are plain "YYYY-MM-DD" strings (UTC dates), so server and browser always agree. */
export type CalendarBlock = { id?: string; start: string; end: string; note?: string | null };
export type CalendarBooking = { date: string; label?: string };

const WEEKDAYS = ["L", "Ma", "Mi", "J", "V", "S", "D"];

export function toDay(d: Date): string {
  return d.toISOString().slice(0, 10);
}

/** Today's date in Romania (the marketplace timezone), as "YYYY-MM-DD". */
export function todayLocal(): string {
  return new Intl.DateTimeFormat("en-CA", { timeZone: "Europe/Bucharest", year: "numeric", month: "2-digit", day: "2-digit" }).format(new Date());
}

function addMonths(year: number, month: number, delta: number) {
  const d = new Date(Date.UTC(year, month + delta, 1));
  return { year: d.getUTCFullYear(), month: d.getUTCMonth() };
}

function monthDays(year: number, month: number): (string | null)[] {
  const first = new Date(Date.UTC(year, month, 1));
  const offset = (first.getUTCDay() + 6) % 7; // Monday first
  const count = new Date(Date.UTC(year, month + 1, 0)).getUTCDate();
  const cells: (string | null)[] = Array.from({ length: offset }, () => null);
  for (let d = 1; d <= count; d++) cells.push(toDay(new Date(Date.UTC(year, month, d))));
  while (cells.length % 7) cells.push(null);
  return cells;
}

const monthLabel = (year: number, month: number) =>
  new Intl.DateTimeFormat("ro-RO", { month: "long", year: "numeric", timeZone: "UTC" }).format(new Date(Date.UTC(year, month, 1)));

/**
 * Month-grid availability calendar. Read-only for visitors (shows only "indisponibil"/"ocupat"),
 * selectable for the artist (click a start day, then an end day).
 */
export function AvailabilityCalendar({
  blocks,
  bookings,
  months = 2,
  selectable,
  selection,
  onSelect,
  onBlockClick,
}: {
  blocks: CalendarBlock[];
  bookings: CalendarBooking[];
  months?: 1 | 2;
  selectable?: boolean;
  selection?: { start: string; end: string } | null;
  onSelect?: (range: { start: string; end: string }) => void;
  onBlockClick?: (block: CalendarBlock) => void;
}) {
  const today = todayLocal();
  const [cursor, setCursor] = useState(() => ({ year: Number(today.slice(0, 4)), month: Number(today.slice(5, 7)) - 1 }));
  const [anchor, setAnchor] = useState<string | null>(null);
  const [hover, setHover] = useState<string | null>(null);
  const bookedSet = useMemo(() => new Set(bookings.map((b) => b.date)), [bookings]);
  const blockFor = (day: string) => blocks.find((b) => b.start <= day && day <= b.end);

  function click(day: string) {
    const block = blockFor(day);
    if (block && onBlockClick && !anchor) {
      onBlockClick(block);
      return;
    }
    if (!selectable || !onSelect || day < today) return;
    if (!anchor) {
      setAnchor(day);
      onSelect({ start: day, end: day });
    } else {
      const [start, end] = anchor <= day ? [anchor, day] : [day, anchor];
      onSelect({ start, end });
      setAnchor(null);
    }
  }

  const pending = anchor && hover ? (anchor <= hover ? { start: anchor, end: hover } : { start: hover, end: anchor }) : null;
  const range = pending ?? selection ?? null;
  const shown = Array.from({ length: months }, (_, i) => addMonths(cursor.year, cursor.month, i));

  return (
    <div>
      <div className="mb-3 flex items-center justify-between gap-2">
        <Button size="iconSm" variant="ghost" aria-label={t.calendar.prev} onClick={() => setCursor(addMonths(cursor.year, cursor.month, -1))}>
          <ChevronLeft />
        </Button>
        <p className="text-sm font-bold text-ink-soft capitalize sm:hidden">{monthLabel(cursor.year, cursor.month)}</p>
        <Button size="iconSm" variant="ghost" aria-label={t.calendar.next} onClick={() => setCursor(addMonths(cursor.year, cursor.month, 1))}>
          <ChevronRight />
        </Button>
      </div>
      <div className={cn("grid gap-6", months === 2 && "md:grid-cols-2")}>
        {shown.map(({ year, month }, idx) => (
          <div key={`${year}-${month}`} className={cn(idx > 0 && "hidden md:block")}>
            <p className="mb-2 hidden text-center text-sm font-extrabold capitalize sm:block">{monthLabel(year, month)}</p>
            <div className="grid grid-cols-7 gap-1 text-center text-[11px] font-bold text-ink-faint">
              {WEEKDAYS.map((w) => (
                <span key={w} className="py-1">
                  {w}
                </span>
              ))}
            </div>
            <div className="grid grid-cols-7 gap-1" role="grid" aria-label={monthLabel(year, month)}>
              {monthDays(year, month).map((day, i) => {
                if (!day) return <span key={i} />;
                const past = day < today;
                const block = blockFor(day);
                const booked = bookedSet.has(day);
                const inRange = range && range.start <= day && day <= range.end;
                const label = `${day}${block ? ` - ${t.calendar.unavailable}` : booked ? ` - ${t.calendar.booked}` : ""}`;
                const interactive = (selectable && !past) || (block && onBlockClick);
                return (
                  <button
                    key={day}
                    type="button"
                    aria-label={label}
                    aria-pressed={inRange ? true : undefined}
                    disabled={!interactive}
                    onClick={() => click(day)}
                    onMouseEnter={() => anchor && setHover(day)}
                    className={cn(
                      "relative flex aspect-square items-center justify-center rounded-lg text-sm font-semibold transition-colors",
                      interactive ? "cursor-pointer" : "cursor-default",
                      past && "text-ink-faint/60",
                      !past && !block && !booked && !inRange && "bg-surface text-ink hover:bg-brand-50",
                      block && !inRange && "bg-coral-100 text-coral-500 line-through decoration-coral-500/60",
                      booked && !block && !inRange && "bg-success-50 text-success-600",
                      inRange && "bg-brand-600 text-white",
                      day === today && "ring-2 ring-brand-400 ring-offset-1",
                    )}
                  >
                    {Number(day.slice(8))}
                    {booked && <span className="absolute bottom-1 size-1 rounded-full bg-current" aria-hidden />}
                  </button>
                );
              })}
            </div>
          </div>
        ))}
      </div>
      <div className="mt-4 flex flex-wrap gap-x-4 gap-y-1.5 text-xs text-ink-muted">
        <span className="inline-flex items-center gap-1.5">
          <span className="size-3 rounded border border-line bg-surface" /> {t.calendar.free}
        </span>
        <span className="inline-flex items-center gap-1.5">
          <span className="size-3 rounded bg-coral-100 ring-1 ring-coral-500/40" /> {t.calendar.unavailable}
        </span>
        <span className="inline-flex items-center gap-1.5">
          <span className="size-3 rounded bg-success-50 ring-1 ring-success-600/40" /> {t.calendar.booked}
        </span>
        {selectable && (
          <span className="inline-flex items-center gap-1.5">
            <span className="size-3 rounded bg-brand-600" /> {t.calendar.selected}
          </span>
        )}
      </div>
    </div>
  );
}
