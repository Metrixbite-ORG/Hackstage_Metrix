"use client";
import { useMemo, useState, useTransition } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { AlertTriangle, Check, ListMusic, Loader2, Plus, Save, Sparkles, X } from "lucide-react";
import { toast } from "sonner";
import { fmt, t } from "@/lib/i18n";
import { formatMoney } from "@/lib/format";
import { cn } from "@/lib/utils";
import { computeLineupTotals, type CostKind } from "@/server/services/lineup-math";
import type { LineupCandidate, LineupPosition } from "@/server/services/lineup";
import { Button } from "@/components/ui/button";
import { Field, Input, Textarea } from "@/components/ui/input";
import { Avatar, Badge, Card } from "@/components/ui/primitives";
import { Notice } from "@/components/shared";
import { AISourceNotice } from "@/features/ai/ai-source-notice";
import { BookingRequestDialog } from "@/features/bookings/booking-request-dialog";
import { generateLineup, saveLineup } from "./actions";

const costTone: Record<CostKind, "success" | "brand" | "warning" | "neutral"> = {
  CONFIRMED: "success",
  STARTING_PRICE: "brand",
  ESTIMATED: "warning",
  UNKNOWN: "neutral",
};

function CandidateRow({ c, active, onPick }: { c: LineupCandidate; active: boolean; onPick: () => void }) {
  return (
    <button
      type="button"
      onClick={onPick}
      aria-pressed={active}
      className={cn(
        "flex w-full cursor-pointer items-center gap-3 rounded-xl border p-2.5 text-left transition-colors",
        active ? "border-brand-400 bg-brand-50" : "border-line bg-surface hover:border-brand-200",
      )}
    >
      <Avatar src={c.talent.avatarUrl} name={c.talent.displayName} size="sm" />
      <span className="min-w-0 flex-1">
        <span className="block truncate text-sm font-semibold">{c.talent.displayName}</span>
        <span className="block truncate text-xs text-ink-muted">
          {c.costMinor != null ? formatMoney(c.costMinor) : t.lineup.costKinds.UNKNOWN} · {c.score}%
        </span>
      </span>
      {active && <Check className="size-4 text-brand-600" />}
    </button>
  );
}

export function LineupBuilder({
  eventId,
  organizationId,
  organizationName,
  defaultBudgetRon,
}: {
  eventId: string;
  organizationId: string;
  organizationName: string;
  defaultBudgetRon: number | null;
}) {
  const router = useRouter();
  const [brief, setBrief] = useState("");
  const [budget, setBudget] = useState<string>(defaultBudgetRon != null ? String(defaultBudgetRon) : "");
  const [positions, setPositions] = useState<LineupPosition[] | null>(null);
  const [meta, setMeta] = useState<{ source: "ai" | "fallback"; reason?: string } | null>(null);
  const [title, setTitle] = useState("Line-up propus");
  const [pending, start] = useTransition();
  const [saving, startSave] = useTransition();

  const budgetMinor = budget ? Math.round(Number(budget) * 100) : null;
  const totals = useMemo(
    () =>
      positions
        ? computeLineupTotals(
            positions.map((p) => ({ filled: !!p.selected, costKind: p.selected?.costKind ?? "UNKNOWN", costMinor: p.selected?.costMinor ?? null })),
            budgetMinor,
          )
        : null,
    [positions, budgetMinor],
  );

  function pick(i: number, c: LineupCandidate) {
    setPositions((ps) => ps && ps.map((p, idx) => (idx === i ? { ...p, selected: c } : p)));
  }
  function remove(i: number) {
    setPositions((ps) => ps && ps.filter((_, idx) => idx !== i));
  }

  return (
    <div className="space-y-6">
      <Card className="overflow-hidden">
        <div className="bg-night p-6 text-white sm:p-8">
          <p className="flex items-center gap-2 text-lg font-extrabold">
            <ListMusic className="size-5 text-brand-300" /> {t.lineup.title}
          </p>
          <p className="mt-1 max-w-2xl text-sm text-white/70">{t.lineup.subtitle}</p>
          <form
            className="mt-5 grid grid-cols-1 gap-3 lg:grid-cols-[1fr_200px]"
            action={() =>
              start(async () => {
                const res = await generateLineup({ eventId, brief, budgetRon: budget ? Number(budget) : null });
                if (!res.ok) {
                  toast.error(res.fieldErrors ? Object.values(res.fieldErrors)[0] : res.error);
                  return;
                }
                setPositions(res.data.positions);
                setMeta({ source: res.data.source, reason: res.data.reason });
                if (!budget && res.data.budgetMinor != null) setBudget(String(res.data.budgetMinor / 100));
              })
            }
          >
            <Textarea
              value={brief}
              onChange={(e) => setBrief(e.target.value)}
              placeholder={t.lineup.briefPlaceholder}
              aria-label={t.lineup.briefLabel}
              rows={3}
              maxLength={3000}
              className="border-white/10 bg-night-soft text-white placeholder:text-white/40"
            />
            <div className="flex flex-col gap-3">
              <Input
                type="number"
                min={0}
                step="any"
                value={budget}
                onChange={(e) => setBudget(e.target.value)}
                placeholder={t.lineup.budget}
                aria-label={t.lineup.budget}
                className="border-white/10 bg-night-soft text-white placeholder:text-white/40"
              />
              <Button type="submit" disabled={pending || brief.trim().length < 15}>
                {pending ? <Loader2 className="animate-spin" /> : <Sparkles />} {pending ? t.lineup.generating : t.lineup.generate}
              </Button>
            </div>
          </form>
        </div>
      </Card>

      {positions && meta && totals && (
        <>
          <AISourceNotice source={meta.source} reason={meta.reason} />
          <div className="grid gap-4 sm:grid-cols-3">
            <Card className="p-5">
              <p className="text-sm text-ink-muted">{t.lineup.total}</p>
              <p className="mt-1 text-2xl font-extrabold">{formatMoney(totals.knownMinor)}</p>
              {totals.unknownCount > 0 && <p className="mt-0.5 text-xs text-warning-600">{fmt(t.lineup.unknownCount, { count: totals.unknownCount })}</p>}
            </Card>
            <Card className="p-5">
              <p className="text-sm text-ink-muted">{t.lineup.budget}</p>
              <p className="mt-1 text-2xl font-extrabold">{budgetMinor != null ? formatMoney(budgetMinor) : "-"}</p>
            </Card>
            <Card className={cn("p-5", totals.overBudget && "border-danger-600/30 bg-danger-50")}>
              <p className="text-sm text-ink-muted">{totals.overBudget ? t.lineup.overBudget : t.lineup.remaining}</p>
              <p className={cn("mt-1 text-2xl font-extrabold", totals.overBudget ? "text-danger-600" : "text-success-600")}>
                {totals.remainingMinor != null ? formatMoney(Math.abs(totals.remainingMinor)) : "-"}
              </p>
            </Card>
          </div>

          <div className="grid gap-4 lg:grid-cols-2">
            {positions.map((p, i) => (
              <Card key={`${p.label}-${i}`} className="p-5">
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <p className="text-xs font-bold tracking-wide text-ink-faint uppercase">{t.lineup.position}</p>
                    <p className="text-lg font-bold">{p.label}</p>
                    {p.reason && <p className="text-xs text-ink-muted">{p.reason}</p>}
                  </div>
                  <Button size="iconSm" variant="ghost" aria-label={t.lineup.removePosition} onClick={() => remove(i)}>
                    <X />
                  </Button>
                </div>
                {p.selected ? (
                  <div className="mt-4 space-y-3">
                    <div className="flex items-center gap-3 rounded-xl bg-muted p-3">
                      <Avatar src={p.selected.talent.avatarUrl} name={p.selected.talent.displayName} />
                      <div className="min-w-0 flex-1">
                        <Link href={`/talent/${p.selected.talent.slug}`} className="block truncate font-bold hover:text-brand-700" target="_blank">
                          {p.selected.talent.displayName}
                        </Link>
                        <p className="truncate text-xs text-ink-muted">{p.selected.reasons.join(" · ") || p.selected.talent.headline}</p>
                      </div>
                      <div className="text-right">
                        <p className="font-bold">{p.selected.costMinor != null ? formatMoney(p.selected.costMinor) : "-"}</p>
                        <Badge tone={costTone[p.selected.costKind]}>{t.lineup.costKinds[p.selected.costKind]}</Badge>
                      </div>
                    </div>
                    {p.candidates.length > 1 && (
                      <div>
                        <p className="mb-1.5 text-xs font-semibold text-ink-muted">{t.lineup.alternatives}</p>
                        <div className="grid gap-2 sm:grid-cols-2">
                          {p.candidates.map((c) => (
                            <CandidateRow key={c.talent.id} c={c} active={p.selected?.talent.id === c.talent.id} onPick={() => pick(i, c)} />
                          ))}
                        </div>
                      </div>
                    )}
                    <BookingRequestDialog
                      talentProfileId={p.selected.talent.id}
                      talentName={p.selected.talent.displayName}
                      services={[]}
                      organizations={[{ id: organizationId, name: organizationName }]}
                      signedIn
                      loginNext=""
                      label={t.lineup.invite}
                      variant="soft"
                    />
                  </div>
                ) : (
                  <div className="mt-4 space-y-3">
                    <Notice tone="warning" icon={AlertTriangle}>
                      {t.lineup.unfilled}
                    </Notice>
                    <Button asChild size="sm" variant="secondary">
                      <Link href={`/app/opportunities/new?org=${organizationId}&event=${eventId}&title=${encodeURIComponent(p.label)}${p.categorySlug ? `&category=${p.categorySlug}` : ""}`}>
                        <Plus /> {t.lineup.createGig}
                      </Link>
                    </Button>
                  </div>
                )}
              </Card>
            ))}
          </div>

          <Card className="flex flex-col gap-3 p-5 sm:flex-row sm:items-end">
            <Field label={t.lineup.title2} htmlFor="lineup-title" className="flex-1">
              <Input id="lineup-title" value={title} onChange={(e) => setTitle(e.target.value)} maxLength={120} />
            </Field>
            <Button
              disabled={saving || !positions.length}
              onClick={() =>
                startSave(async () => {
                  const res = await saveLineup({
                    eventId,
                    title,
                    brief,
                    budgetRon: budget ? Number(budget) : null,
                    source: meta.source,
                    items: positions.map((p) => ({ positionLabel: p.label, categorySlug: p.categorySlug, talentProfileId: p.selected?.talent.id ?? null, reason: p.reason || null })),
                  });
                  if (res.ok) {
                    toast.success(res.message);
                    router.refresh();
                  } else toast.error(res.error);
                })
              }
            >
              <Save /> {t.lineup.save}
            </Button>
          </Card>
          <p className="text-xs text-ink-muted">{t.lineup.disclaimer}</p>
        </>
      )}
    </div>
  );
}
