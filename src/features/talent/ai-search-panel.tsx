"use client";
import { useState, useTransition } from "react";
import { usePathname, useRouter } from "next/navigation";
import { Loader2, Sparkles } from "lucide-react";
import { toast } from "sonner";
import { t } from "@/lib/i18n";
import { formatMoney } from "@/lib/format";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/input";
import { Badge } from "@/components/ui/primitives";
import { EmptyState, Notice } from "@/components/shared";
import { TalentCard } from "./talent-card";
import { searchTalentWithAI, type AISearchResponse } from "./ai-search-actions";

export function AISearchPanel({ autoFocus }: { autoFocus?: boolean }) {
  const router = useRouter();
  const pathname = usePathname();
  const [query, setQuery] = useState("");
  const [result, setResult] = useState<Extract<AISearchResponse, { ok: true }> | null>(null);
  const [pending, start] = useTransition();

  function run(text = query) {
    if (text.trim().length < 5) {
      toast.error(t.ai.tooShort);
      return;
    }
    start(async () => {
      const res = await searchTalentWithAI(text);
      if (!res.ok) {
        if (res.requiresAuth) {
          toast.info(t.auth.loginRequired, { description: t.auth.loginRequiredBody });
          router.push(`/login?next=${encodeURIComponent(`${pathname}?ai=1`)}`);
        } else toast.error(t.ai.tooShort);
        return;
      }
      setResult(res);
    });
  }

  const c = result?.criteria;
  const chips = c
    ? [
        ...c.categories.map((v) => `${t.aiSearch.criteria.category}: ${v}`),
        ...c.genres.map((v) => `${t.aiSearch.criteria.genre}: ${v}`),
        c.city && `${t.aiSearch.criteria.city}: ${c.city}`,
        c.maxBudgetMinor != null && `${t.aiSearch.criteria.budget}: ${formatMoney(c.maxBudgetMinor)}`,
        c.recurrence && `${t.aiSearch.criteria.recurrence}: ${c.recurrence}`,
        c.remote && t.aiSearch.criteria.remote,
      ].filter((v): v is string => !!v)
    : [];

  return (
    <section className="rounded-[1.5rem] border border-brand-200 bg-gradient-to-br from-brand-50 to-surface p-5 sm:p-7">
      <div className="flex items-center gap-2 text-brand-700">
        <Sparkles className="size-5" />
        <h2 className="font-extrabold">{t.aiSearch.title}</h2>
      </div>
      <form
        className="mt-4 flex flex-col gap-3"
        onSubmit={(e) => {
          e.preventDefault();
          run();
        }}
      >
        <Textarea
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder={t.aiSearch.placeholder}
          aria-label={t.aiSearch.title}
          rows={2}
          autoFocus={autoFocus}
          maxLength={1500}
          className="min-h-16 bg-surface"
          onKeyDown={(e) => {
            if (e.key === "Enter" && !e.shiftKey) {
              e.preventDefault();
              run();
            }
          }}
        />
        <div className="flex flex-wrap items-center gap-2">
          <Button type="submit" disabled={pending}>
            {pending ? <Loader2 className="animate-spin" /> : <Sparkles />}
            {pending ? t.aiSearch.searching : t.aiSearch.submit}
          </Button>
          {t.aiSearch.examples.map((ex) => (
            <button
              key={ex}
              type="button"
              onClick={() => {
                setQuery(ex);
                run(ex);
              }}
              className="cursor-pointer rounded-full border border-brand-200 bg-surface px-3 py-1.5 text-xs font-medium text-brand-800 hover:bg-brand-100"
            >
              {ex}
            </button>
          ))}
        </div>
      </form>

      {result && (
        <div className="mt-6 space-y-4">
          <Notice tone={result.source === "ai" ? "ai" : "neutral"}>
            {result.source === "ai" ? t.aiSearch.aiNotice : t.aiSearch.fallbackNotice}
          </Notice>
          {chips.length > 0 && (
            <div className="flex flex-wrap items-center gap-2">
              <span className="text-sm font-semibold text-ink-soft">{t.aiSearch.understood}</span>
              {chips.map((chip) => (
                <Badge key={chip} tone="brand">
                  {chip}
                </Badge>
              ))}
            </div>
          )}
          {result.results.length ? (
            <>
              <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
                {result.results.map((r) => (
                  <TalentCard key={r.talent.id} talent={r.talent} favorited={r.favorited} match={{ score: r.score, reasons: r.reasons }} />
                ))}
              </div>
              <p className="text-xs text-ink-muted">{t.aiSearch.matchDisclaimer}</p>
            </>
          ) : (
            <EmptyState title={t.aiSearch.noMatches} />
          )}
        </div>
      )}
    </section>
  );
}
