import { ro, type Dictionary } from "./ro";
import { enumLabels } from "./enums";

export const LOCALE = "ro-RO";
export const TIMEZONE = "Europe/Bucharest";

/** Active dictionary. Romanian is the only locale today; swap here when adding more. */
export const t: Dictionary = ro;
export const labels = enumLabels;

/** Replaces {placeholders} in a dictionary string. */
export function fmt(template: string, vars: Record<string, string | number>): string {
  return template.replace(/\{(\w+)\}/g, (_, key: string) => String(vars[key] ?? `{${key}}`));
}

/**
 * Romanian plural forms: 1 → one ("1 recenzie"), 0 and 2-19 (mod 100) → few ("3 recenzii"),
 * otherwise many with "de" ("20 de recenzii").
 */
export function plural(count: number, forms: { one: string; few: string; many: string }): string {
  const mod = Math.abs(count) % 100;
  const form = count === 1 ? forms.one : count === 0 || (mod >= 1 && mod <= 19) ? forms.few : forms.many;
  return form.replace("{count}", String(count));
}
