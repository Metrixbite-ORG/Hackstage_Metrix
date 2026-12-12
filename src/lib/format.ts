import { LOCALE, TIMEZONE } from "@/lib/i18n";

/** Formats integer minor units (bani/cents) for display. Never mixes currencies. */
export function formatMoney(minor: number | null | undefined, currency = "RON"): string {
  if (minor == null) return "-";
  return new Intl.NumberFormat(LOCALE, {
    style: "currency",
    currency,
    maximumFractionDigits: minor % 100 === 0 ? 0 : 2,
    minimumFractionDigits: minor % 100 === 0 ? 0 : 2,
  }).format(minor / 100);
}

export function toMinor(major: number): number {
  return Math.round(major * 100);
}

export function toMajor(minor: number | null | undefined): number | undefined {
  return minor == null ? undefined : minor / 100;
}

export function formatDate(date: Date | string | null | undefined, opts?: Intl.DateTimeFormatOptions): string {
  if (!date) return "-";
  return new Intl.DateTimeFormat(LOCALE, {
    timeZone: TIMEZONE,
    day: "numeric",
    month: "long",
    year: "numeric",
    ...opts,
  }).format(new Date(date));
}

/** yyyy-mm-dd in Bucharest time, for <input type="date"> values. */
export function toDateInput(date: Date | string | null | undefined): string {
  if (!date) return "";
  return new Intl.DateTimeFormat("en-CA", { timeZone: TIMEZONE }).format(new Date(date));
}

export function formatRelative(date: Date | string): string {
  const diffSec = Math.round((new Date(date).getTime() - Date.now()) / 1000);
  const rtf = new Intl.RelativeTimeFormat(LOCALE, { numeric: "auto" });
  const units: [Intl.RelativeTimeFormatUnit, number][] = [
    ["year", 31536000],
    ["month", 2592000],
    ["week", 604800],
    ["day", 86400],
    ["hour", 3600],
    ["minute", 60],
  ];
  for (const [unit, secs] of units) {
    if (Math.abs(diffSec) >= secs) return rtf.format(Math.round(diffSec / secs), unit);
  }
  return "chiar acum";
}

export function initials(name: string): string {
  return name
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((p) => p[0]!.toUpperCase())
    .join("");
}

/** ASCII kebab-case slug, stripping Romanian diacritics. */
export function slugify(input: string): string {
  return input
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 60);
}

/** Splits a comma/newline separated string into trimmed unique values. */
export function splitList(input: string | null | undefined, max = 30): string[] {
  if (!input) return [];
  return [...new Set(input.split(/[,\n]/).map((s) => s.trim()).filter(Boolean))].slice(0, max);
}
