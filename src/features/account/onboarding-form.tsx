"use client";
import { useState, useTransition } from "react";
import { Building2, Camera, CalendarDays, Megaphone, Search, Sparkles, Target, UserPlus, Check, ArrowLeft, type LucideIcon } from "lucide-react";
import { toast } from "sonner";
import { ONBOARDING_INTENTS, type OnboardingIntent } from "@/config/onboarding";
import { t } from "@/lib/i18n";
import { cn } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import { Avatar } from "@/components/ui/primitives";
import { FollowButton } from "@/features/social/toggle-buttons";
import type { TalentCardData } from "@/server/services/talent-queries";
import { completeOnboarding, onboardingSuggestions } from "./actions";

const icons: Record<OnboardingIntent, LucideIcon> = {
  discover: Search,
  hire: UserPlus,
  promote: Sparkles,
  "find-gigs": Target,
  recruit: Building2,
  "organize-events": CalendarDays,
  campaigns: Megaphone,
  "share-content": Camera,
};

type Interest = { slug: string; name: string };

/** Two light, skippable steps: what you want to do (intents) → what you like (interests + artists to follow). */
export function OnboardingForm({ initial, initialInterests, categories, genres }: { initial: string[]; initialInterests: string[]; categories: Interest[]; genres: Interest[] }) {
  const [step, setStep] = useState<1 | 2>(1);
  const [selected, setSelected] = useState<OnboardingIntent[]>(initial.filter((i): i is OnboardingIntent => (ONBOARDING_INTENTS as readonly string[]).includes(i)));
  const [interests, setInterests] = useState<string[]>(initialInterests);
  const [suggestions, setSuggestions] = useState<TalentCardData[] | null>(null);
  const [pending, start] = useTransition();
  const [loadingSuggestions, startSuggestions] = useTransition();
  const toggle = (i: OnboardingIntent) => setSelected((s) => (s.includes(i) ? s.filter((x) => x !== i) : [...s, i]));

  function toggleInterest(slug: string) {
    const next = interests.includes(slug) ? interests.filter((x) => x !== slug) : [...interests, slug];
    setInterests(next);
    startSuggestions(async () => {
      const res = await onboardingSuggestions(next);
      if (!res.ok) {
        toast.error(res.error);
        return;
      }
      setSuggestions(res.data.talents);
    });
  }

  const finish = (withData: boolean) => start(() => completeOnboarding(withData ? { intents: selected, interests } : { intents: [], interests: [] }));

  if (step === 1) {
    return (
      <div className="mt-8">
        <p className="mb-3 text-xs font-bold tracking-wider text-ink-faint uppercase">{t.onboarding.stepOf.replace("{step}", "1")}</p>
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
          {ONBOARDING_INTENTS.map((intent) => {
            const Icon = icons[intent];
            const active = selected.includes(intent);
            return (
              <button
                key={intent}
                type="button"
                onClick={() => toggle(intent)}
                aria-pressed={active}
                className={cn(
                  "flex cursor-pointer items-center gap-3 rounded-card border p-4 text-left transition-colors",
                  active ? "border-brand-400 bg-brand-50" : "border-line bg-surface hover:border-brand-200",
                )}
              >
                <span className={cn("flex size-10 shrink-0 items-center justify-center rounded-xl", active ? "bg-brand-600 text-white" : "bg-muted text-ink-soft")}>
                  {active ? <Check className="size-5" /> : <Icon className="size-5" />}
                </span>
                <span className="text-sm font-semibold text-ink">{t.onboarding.intents[intent]}</span>
              </button>
            );
          })}
        </div>
        <div className="mt-8 flex gap-3">
          <Button size="lg" disabled={pending} onClick={() => setStep(2)}>
            {t.onboarding.next}
          </Button>
          <Button size="lg" variant="ghost" disabled={pending} onClick={() => finish(false)}>
            {t.onboarding.skip}
          </Button>
        </div>
      </div>
    );
  }

  const chip = (c: Interest) => {
    const active = interests.includes(c.slug);
    return (
      <button
        key={c.slug}
        type="button"
        onClick={() => toggleInterest(c.slug)}
        aria-pressed={active}
        className={cn(
          "inline-flex cursor-pointer items-center gap-1 rounded-full border px-3 py-1.5 text-sm font-semibold transition-colors",
          active ? "border-brand-500 bg-brand-600 text-white" : "border-line bg-surface text-ink-soft hover:border-brand-300",
        )}
      >
        {active && <Check className="size-3.5" />} {c.name}
      </button>
    );
  };

  return (
    <div className="mt-8 space-y-6">
      <div>
        <p className="mb-1 text-xs font-bold tracking-wider text-ink-faint uppercase">{t.onboarding.stepOf.replace("{step}", "2")}</p>
        <h2 className="text-xl font-extrabold">{t.onboarding.interestsTitle}</h2>
        <p className="text-sm text-ink-muted">{t.onboarding.interestsSubtitle}</p>
      </div>
      <div className="flex flex-wrap gap-2">{categories.map(chip)}</div>
      <div>
        <p className="mb-2 text-sm font-bold text-ink-soft">{t.onboarding.genres}</p>
        <div className="flex flex-wrap gap-2">{genres.map(chip)}</div>
      </div>

      {(suggestions || loadingSuggestions) && (
        <div className={cn("rounded-card border border-line bg-surface p-4 transition-opacity", loadingSuggestions && "opacity-60")}>
          <p className="mb-3 font-bold">{t.onboarding.suggestionsTitle}</p>
          {suggestions?.length ? (
            <ul className="grid grid-cols-1 gap-2 sm:grid-cols-2">
              {suggestions.map((s) => (
                <li key={s.id} className="flex items-center gap-3 rounded-xl border border-line p-2.5">
                  <Avatar src={s.avatarUrl} name={s.displayName} size="sm" />
                  <span className="min-w-0 flex-1">
                    <span className="block truncate text-sm font-semibold">{s.displayName}</span>
                    <span className="block truncate text-xs text-ink-muted">{s.primaryCategory ?? s.headline}</span>
                  </span>
                  <FollowButton id={s.id} iconOnly />
                </li>
              ))}
            </ul>
          ) : (
            <p className="text-sm text-ink-muted">{loadingSuggestions ? t.common.loading : t.onboarding.noSuggestions}</p>
          )}
        </div>
      )}

      <div className="flex flex-wrap gap-3">
        <Button size="lg" disabled={pending} onClick={() => finish(true)}>
          {pending ? t.common.loading : t.onboarding.finish}
        </Button>
        <Button size="lg" variant="ghost" disabled={pending} onClick={() => setStep(1)}>
          <ArrowLeft /> {t.common.back}
        </Button>
      </div>
    </div>
  );
}
