"use client";
import { useState, useTransition } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { ArrowDown, ArrowUp, Check, Copy, Plus, X } from "lucide-react";
import { toast } from "sonner";
import { t } from "@/lib/i18n";
import { cn } from "@/lib/utils";
import { PROFILE_THEMES, PROFILE_THEME_KEYS, themeStyle, type ProfileThemeKey } from "@/config/profile-themes";
import { Button } from "@/components/ui/button";
import { Checkbox, Field, Input, Textarea } from "@/components/ui/input";
import { Card } from "@/components/ui/primitives";
import { AIBox, AIButton } from "@/components/ai/ai-assist";
import { AISourceNotice } from "@/features/ai/ai-source-notice";
import { aiHighlights, aiPromoKit, aiShowcase } from "@/features/ai/actions";
import { saveShowcase } from "./showcase-actions";
import { ShowcasePlayer } from "./showcase-player";

export type ShowcaseItem = { id: string; url: string; type: "IMAGE" | "VIDEO"; title: string | null };
type Slide = { itemId: string; caption: string };
type Source = { source: "ai" | "fallback"; reason?: string };
type Promo = { instagramCaption: string; shortPitch: string; pressBlurb: string; hashtags: string[] };

/** Manual + AI showcase editor. AI only fills the editor state; saving is explicit. */
export function ShowcaseEditor({
  items,
  initial,
  displayName,
}: {
  items: ShowcaseItem[];
  initial: { enabled: boolean; title: string; slides: Slide[]; accentTheme: string; highlights: string[] };
  displayName: string;
}) {
  const router = useRouter();
  const [pending, start] = useTransition();
  const [aiPending, startAI] = useTransition();
  const [enabled, setEnabled] = useState(initial.enabled);
  const [title, setTitle] = useState(initial.title);
  const [theme, setTheme] = useState<ProfileThemeKey>((PROFILE_THEME_KEYS as string[]).includes(initial.accentTheme) ? (initial.accentTheme as ProfileThemeKey) : "violet");
  const [slides, setSlides] = useState<Slide[]>(initial.slides.filter((s) => items.some((i) => i.id === s.itemId)));
  const [focus, setFocus] = useState("");
  const [aiSource, setAiSource] = useState<Source | null>(null);
  const [promoFocus, setPromoFocus] = useState("");
  const [promo, setPromo] = useState<(Promo & Source) | null>(null);
  const [highlights, setHighlights] = useState<string[]>([...initial.highlights, "", "", "", ""].slice(0, 4));
  const [hlSource, setHlSource] = useState<Source | null>(null);

  function runHighlights() {
    startAI(async () => {
      const res = await aiHighlights();
      if (!res.ok) {
        toast.error(res.error);
        return;
      }
      setHighlights([...res.data.data.highlights, "", "", "", ""].slice(0, 4));
      setHlSource({ source: res.data.source, reason: res.data.reason });
    });
  }

  const byId = new Map(items.map((i) => [i.id, i]));
  const move = (from: number, to: number) =>
    setSlides((s) => {
      if (to < 0 || to >= s.length) return s;
      const next = [...s];
      const [it] = next.splice(from, 1);
      next.splice(to, 0, it!);
      return next;
    });
  const toggleItem = (item: ShowcaseItem) =>
    setSlides((s) => (s.some((x) => x.itemId === item.id) ? s.filter((x) => x.itemId !== item.id) : [...s, { itemId: item.id, caption: item.title ?? "" }]));

  function runAI() {
    startAI(async () => {
      const res = await aiShowcase(focus);
      if (!res.ok) {
        toast.error(res.error);
        return;
      }
      setSlides(res.data.data.slides);
      if (res.data.data.title) setTitle(res.data.data.title);
      setEnabled(true);
      setAiSource({ source: res.data.source, reason: res.data.reason });
      toast.success(t.showcase.aiApplied);
    });
  }

  function runPromo() {
    startAI(async () => {
      const res = await aiPromoKit(promoFocus);
      if (!res.ok) {
        toast.error(res.error);
        return;
      }
      setPromo({ ...res.data.data, source: res.data.source, reason: res.data.reason });
    });
  }

  function save() {
    start(async () => {
      const res = await saveShowcase({ enabled, title, accentTheme: theme, slides, highlights: highlights.map((h) => h.trim()).filter(Boolean) });
      if (res.ok) toast.success(res.message);
      else toast.error(res.error);
      router.refresh();
    });
  }

  const copy = async (text: string) => {
    try {
      await navigator.clipboard.writeText(text);
      toast.success(t.showcase.copied);
    } catch {
      toast.error(t.common.error);
    }
  };

  const previewSlides = slides
    .map((s) => {
      const it = byId.get(s.itemId);
      return it ? { key: it.id, url: it.url, type: it.type, caption: s.caption || it.title || displayName } : null;
    })
    .filter((v): v is NonNullable<typeof v> => !!v);

  if (!items.length) {
    return (
      <Card className="p-8 text-center">
        <p className="font-semibold">{t.showcase.emptyPortfolio}</p>
        <Button asChild className="mt-4">
          <Link href="/app/talent/portfolio">{t.showcase.goPortfolio}</Link>
        </Button>
      </Card>
    );
  }

  return (
    <div className="space-y-6" style={themeStyle(theme)}>
      <AIBox title={t.showcase.aiTitle}>
        <p className="text-sm text-ink-soft">{t.showcase.aiBody}</p>
        <div className="flex flex-col gap-2 sm:flex-row sm:items-end">
          <Field label={t.showcase.aiFocus} htmlFor="sc-focus" className="flex-1">
            <Input id="sc-focus" value={focus} onChange={(e) => setFocus(e.target.value)} maxLength={500} placeholder={t.showcase.aiFocusPlaceholder} className="bg-surface" />
          </Field>
          <AIButton pending={aiPending} onClick={runAI}>
            {t.showcase.aiGenerate}
          </AIButton>
        </div>
        {aiSource && <AISourceNotice source={aiSource.source} reason={aiSource.reason} />}
      </AIBox>

      <div className="grid grid-cols-1 gap-6 xl:grid-cols-[minmax(0,1fr)_320px]">
        <div className="min-w-0 space-y-6">
          <div>
            <p className="mb-2 text-sm font-bold text-ink-soft">{t.showcase.preview}</p>
            {previewSlides.length ? (
              <ShowcasePlayer slides={previewSlides} title={title} name={displayName} />
            ) : (
              <div className="flex aspect-[21/9] items-center justify-center rounded-card border border-dashed border-line bg-muted/50 p-6 text-center text-sm text-ink-muted">
                {t.showcase.noSlides}
              </div>
            )}
          </div>

          <Card className="p-5">
            <p className="font-bold">{t.showcase.slides}</p>
            <p className="mb-3 text-xs text-ink-muted">{t.showcase.slidesHint}</p>
            {slides.length ? (
              <ol className="space-y-2">
                {slides.map((s, i) => {
                  const it = byId.get(s.itemId);
                  if (!it) return null;
                  return (
                    <li key={s.itemId} className="flex items-center gap-3 rounded-xl border border-line p-2">
                      <span className="w-5 text-center text-xs font-bold text-ink-faint">{i + 1}</span>
                      {it.type === "VIDEO" ? (
                        <video src={it.url} muted preload="metadata" className="size-14 shrink-0 rounded-lg bg-night object-cover" />
                      ) : (
                        // eslint-disable-next-line @next/next/no-img-element
                        <img src={it.url} alt="" className="size-14 shrink-0 rounded-lg object-cover" />
                      )}
                      <Input
                        value={s.caption}
                        onChange={(e) => setSlides((all) => all.map((x, j) => (j === i ? { ...x, caption: e.target.value } : x)))}
                        maxLength={160}
                        aria-label={`${t.showcase.caption} ${i + 1}`}
                        className="min-w-0 flex-1"
                      />
                      <div className="flex shrink-0 gap-0.5">
                        <Button size="iconSm" variant="ghost" aria-label={t.showcase.moveUp} disabled={i === 0} onClick={() => move(i, i - 1)}>
                          <ArrowUp />
                        </Button>
                        <Button size="iconSm" variant="ghost" aria-label={t.showcase.moveDown} disabled={i === slides.length - 1} onClick={() => move(i, i + 1)}>
                          <ArrowDown />
                        </Button>
                        <Button size="iconSm" variant="ghost" aria-label={t.showcase.remove} onClick={() => setSlides((all) => all.filter((_, j) => j !== i))}>
                          <X />
                        </Button>
                      </div>
                    </li>
                  );
                })}
              </ol>
            ) : (
              <p className="text-sm text-ink-muted">{t.showcase.noSlides}</p>
            )}

            <p className="mt-5 mb-2 text-sm font-bold">{t.showcase.addFromPortfolio}</p>
            <div className="grid grid-cols-4 gap-2 sm:grid-cols-6 lg:grid-cols-8">
              {items.map((it) => {
                const active = slides.some((s) => s.itemId === it.id);
                return (
                  <button
                    key={it.id}
                    type="button"
                    onClick={() => toggleItem(it)}
                    aria-pressed={active}
                    aria-label={it.title ?? t.showcase.addFromPortfolio}
                    className={cn("relative aspect-square cursor-pointer overflow-hidden rounded-lg ring-2 ring-offset-2", active ? "ring-brand-500" : "ring-transparent hover:ring-line")}
                  >
                    {it.type === "VIDEO" ? (
                      <video src={it.url} muted preload="metadata" className="size-full bg-night object-cover" />
                    ) : (
                      // eslint-disable-next-line @next/next/no-img-element
                      <img src={it.url} alt="" className="size-full object-cover" loading="lazy" />
                    )}
                    <span className={cn("absolute top-1 right-1 flex size-5 items-center justify-center rounded-full", active ? "bg-brand-600 text-white" : "bg-white/85 text-ink")}>
                      {active ? <Check className="size-3" /> : <Plus className="size-3" />}
                    </span>
                  </button>
                );
              })}
            </div>
          </Card>
        </div>

        <div className="space-y-4">
          <Card className="space-y-4 p-5">
            <Checkbox checked={enabled} onChange={(e) => setEnabled(e.target.checked)} label={t.showcase.enable} />
            <Field label={t.showcase.showcaseTitle} htmlFor="sc-title">
              <Input id="sc-title" value={title} onChange={(e) => setTitle(e.target.value)} maxLength={80} placeholder={t.showcase.titlePlaceholder} />
            </Field>
            <div>
              <p className="text-sm font-semibold text-ink-soft">{t.showcase.theme}</p>
              <p className="mb-2 text-xs text-ink-muted">{t.showcase.themeHint}</p>
              <div className="grid grid-cols-3 gap-2" role="radiogroup" aria-label={t.showcase.theme}>
                {PROFILE_THEME_KEYS.map((k) => {
                  const th = PROFILE_THEMES[k];
                  return (
                    <button
                      key={k}
                      type="button"
                      role="radio"
                      aria-checked={theme === k}
                      onClick={() => setTheme(k)}
                      className={cn("flex cursor-pointer flex-col items-center gap-1 rounded-xl border p-2 text-[11px] font-semibold", theme === k ? "border-ink" : "border-line hover:border-ink-faint")}
                    >
                      <span className="h-6 w-full rounded-md" style={{ background: `linear-gradient(90deg, ${th.accent}, ${th.to})` }} />
                      {th.label}
                    </button>
                  );
                })}
              </div>
            </div>
            <div>
              <div className="mb-1 flex items-center justify-between gap-2">
                <p className="text-sm font-semibold text-ink-soft">{t.showcase.highlights}</p>
                <AIButton size="sm" pending={aiPending} onClick={runHighlights}>
                  {t.showcase.highlightsAI}
                </AIButton>
              </div>
              <p className="mb-2 text-xs text-ink-muted">{t.showcase.highlightsHint}</p>
              <div className="space-y-1.5">
                {highlights.map((h, i) => (
                  <Input
                    key={i}
                    value={h}
                    maxLength={40}
                    onChange={(e) => setHighlights((all) => all.map((x, j) => (j === i ? e.target.value : x)))}
                    placeholder={t.showcase.highlightPlaceholder}
                    aria-label={`${t.showcase.highlights} ${i + 1}`}
                  />
                ))}
              </div>
              {hlSource && (
                <div className="mt-2">
                  <AISourceNotice source={hlSource.source} reason={hlSource.reason} />
                </div>
              )}
            </div>
            <Button className="w-full" disabled={pending} onClick={save}>
              {pending ? t.common.saving : t.showcase.save}
            </Button>
          </Card>

          <AIBox title={t.showcase.promoTitle}>
            <p className="text-sm text-ink-soft">{t.showcase.promoBody}</p>
            <Field label={t.showcase.promoFocus} htmlFor="promo-focus">
              <Input id="promo-focus" value={promoFocus} onChange={(e) => setPromoFocus(e.target.value)} maxLength={600} placeholder={t.showcase.promoFocusPlaceholder} className="bg-surface" />
            </Field>
            <AIButton pending={aiPending} onClick={runPromo}>
              {t.showcase.promoGenerate}
            </AIButton>
            {promo && (
              <div className="space-y-3">
                <AISourceNotice source={promo.source} reason={promo.reason} />
                {(
                  [
                    [t.showcase.promoInstagram, `${promo.instagramCaption}\n\n${promo.hashtags.join(" ")}`],
                    [t.showcase.promoPitch, promo.shortPitch],
                    [t.showcase.promoPress, promo.pressBlurb],
                  ] as const
                ).map(([label, text]) => (
                  <div key={label} className="rounded-xl border border-line bg-surface p-3">
                    <div className="mb-1 flex items-center justify-between gap-2">
                      <p className="text-xs font-bold text-ink-soft">{label}</p>
                      <Button size="sm" variant="ghost" onClick={() => copy(text)}>
                        <Copy /> {t.showcase.copy}
                      </Button>
                    </div>
                    <Textarea readOnly value={text} rows={4} className="text-sm" aria-label={label} />
                  </div>
                ))}
              </div>
            )}
          </AIBox>
        </div>
      </div>
    </div>
  );
}
