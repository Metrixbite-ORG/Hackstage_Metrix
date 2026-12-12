/** All lineup money math happens here, in integer minor units - never in the language model. */
export type CostKind = "CONFIRMED" | "STARTING_PRICE" | "ESTIMATED" | "UNKNOWN";

export type LineupCostItem = { costKind: CostKind; costMinor: number | null; filled: boolean };

export function computeLineupTotals(items: LineupCostItem[], budgetMinor: number | null) {
  let knownMinor = 0;
  let confirmedMinor = 0;
  let unknownCount = 0;
  let unfilledCount = 0;
  for (const i of items) {
    if (!i.filled) {
      unfilledCount++;
      continue;
    }
    if (i.costKind === "UNKNOWN" || i.costMinor == null) {
      unknownCount++;
      continue;
    }
    knownMinor += i.costMinor;
    if (i.costKind === "CONFIRMED") confirmedMinor += i.costMinor;
  }
  const remainingMinor = budgetMinor == null ? null : budgetMinor - knownMinor;
  return {
    knownMinor,
    confirmedMinor,
    unknownCount,
    unfilledCount,
    remainingMinor,
    overBudget: remainingMinor != null && remainingMinor < 0,
  };
}

/**
 * Greedy budget fit: while over budget, swap the most expensive filled position to its cheapest
 * known-price alternative. Deterministic and explainable.
 */
export function fitToBudget<T extends { costMinor: number | null; costKind: CostKind }>(
  positions: { selected: T | null; candidates: T[] }[],
  budgetMinor: number | null,
): { selected: T | null; candidates: T[] }[] {
  if (budgetMinor == null) return positions;
  const out = positions.map((p) => ({ ...p }));
  const total = () => out.reduce((s, p) => s + (p.selected?.costMinor ?? 0), 0);
  for (let guard = 0; guard < 20 && total() > budgetMinor; guard++) {
    const order = out
      .map((p, idx) => ({ p, idx }))
      .filter(({ p }) => p.selected?.costMinor != null)
      .sort((a, b) => (b.p.selected!.costMinor ?? 0) - (a.p.selected!.costMinor ?? 0));
    let swapped = false;
    for (const { p, idx } of order) {
      const cheaper = p.candidates
        .filter((c) => c.costMinor != null && c.costMinor < (p.selected!.costMinor ?? 0))
        .sort((a, b) => a.costMinor! - b.costMinor!)[0];
      if (cheaper) {
        out[idx] = { ...p, selected: cheaper };
        swapped = true;
        break;
      }
    }
    if (!swapped) break;
  }
  return out;
}
