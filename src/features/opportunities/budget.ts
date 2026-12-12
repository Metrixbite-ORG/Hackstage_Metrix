import type { BudgetType } from "@/generated/prisma/enums";
import { formatMoney } from "@/lib/format";
import { labels, t } from "@/lib/i18n";

/** Human budget label. Unpaid opportunities are always labelled explicitly - never ambiguous. */
export function formatBudget(o: {
  budgetType: BudgetType;
  budgetMinMinor: number | null;
  budgetMaxMinor: number | null;
  currency: string;
}): string {
  const min = o.budgetMinMinor;
  const max = o.budgetMaxMinor;
  switch (o.budgetType) {
    case "UNPAID":
      return t.opportunities.unpaidWarning;
    case "UNDISCLOSED":
      return labels.budgetType.UNDISCLOSED;
    case "NEGOTIABLE":
      return min ? `${labels.budgetType.NEGOTIABLE} · ${t.common.from} ${formatMoney(min, o.currency)}` : labels.budgetType.NEGOTIABLE;
    case "RANGE":
      if (min && max) return `${formatMoney(min, o.currency)} - ${formatMoney(max, o.currency)}`;
      if (max) return `≤ ${formatMoney(max, o.currency)}`;
      return min ? `${t.common.from} ${formatMoney(min, o.currency)}` : labels.budgetType.RANGE;
    case "HOURLY":
      return min ? `${formatMoney(min, o.currency)}${t.common.perHour}` : labels.budgetType.HOURLY;
    case "PER_PERFORMANCE":
      return min ? `${formatMoney(min, o.currency)}${t.common.perPerformance}` : labels.budgetType.PER_PERFORMANCE;
    case "FIXED":
    default:
      return min ? formatMoney(min, o.currency) : labels.budgetType.FIXED;
  }
}
