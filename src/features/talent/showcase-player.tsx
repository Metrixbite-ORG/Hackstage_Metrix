"use client";
import { useEffect, useState } from "react";
import { ChevronLeft, ChevronRight, Pause, Play } from "lucide-react";
import { fmt, t } from "@/lib/i18n";
import { cn } from "@/lib/utils";

export type PlayerSlide = { key: string; url: string; type: "IMAGE" | "VIDEO"; caption: string };

const DURATION = 5000;

/**
 * Auto-playing promotional slideshow: cross-fading images with slow "Ken Burns" motion, muted looping videos,
 * captions, dots and manual controls. Uses the profile accent (`--pa`, `--pa-to`) when present.
 */
export function ShowcasePlayer({ slides, title, name, className }: { slides: PlayerSlide[]; title?: string | null; name?: string; className?: string }) {
  const [index, setIndex] = useState(0);
  const [playing, setPlaying] = useState(true);
  const count = slides.length;
  const current = count ? Math.min(index, count - 1) : 0;

  useEffect(() => {
    if (!playing || count < 2) return;
    const timer = setTimeout(() => setIndex((i) => (i + 1) % count), DURATION);
    return () => clearTimeout(timer);
  }, [playing, count, current]);

  if (!count) return null;
  const go = (delta: number) => setIndex((i) => (i + delta + count) % count);

  return (
    <section
      aria-roledescription="carousel"
      aria-label={title ?? t.showcase.featured}
      className={cn("group relative aspect-[16/9] w-full overflow-hidden rounded-card bg-night text-white sm:aspect-[21/9]", className)}
    >
      {slides.map((s, i) => (
        <div
          key={s.key}
          aria-hidden={i !== current}
          className={cn("absolute inset-0 transition-opacity duration-1000", i === current ? "opacity-100" : "opacity-0")}
        >
          {s.type === "VIDEO" ? (
            i === current && <video src={s.url} autoPlay muted loop playsInline className="size-full object-cover" />
          ) : (
            // eslint-disable-next-line @next/next/no-img-element
            <img
              src={s.url}
              alt={s.caption}
              className={cn("size-full object-cover", i === current && playing && "animate-[kenburns_6s_ease-out_forwards]")}
              loading={i === 0 ? "eager" : "lazy"}
            />
          )}
        </div>
      ))}
      <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-night/85 via-night/20 to-transparent" />
      <div className="pointer-events-none absolute inset-x-0 top-0 h-1 bg-white/15">
        <div
          key={`${current}-${playing}`}
          className={cn("h-full bg-gradient-to-r from-[var(--pa,#6d33e0)] to-[var(--pa-to,#f2674f)]", playing && count > 1 ? "animate-[progress_5s_linear_forwards]" : "w-full")}
        />
      </div>

      <div className="absolute inset-x-0 bottom-0 flex flex-col gap-3 p-4 sm:p-6">
        {(title || name) && (
          <p className="text-[11px] font-bold tracking-wider text-white/70 uppercase">
            {[name, title].filter(Boolean).join(" · ")}
          </p>
        )}
        <p className="max-w-2xl text-lg leading-snug font-extrabold drop-shadow sm:text-2xl" aria-live="polite">
          {slides[current]!.caption}
        </p>
        <div className="flex items-center gap-3">
          <div className="flex flex-1 gap-1.5">
            {slides.map((s, i) => (
              <button
                key={s.key}
                type="button"
                onClick={() => setIndex(i)}
                aria-label={fmt(t.showcase.slideOf, { current: i + 1, total: count })}
                aria-current={i === current}
                className={cn("h-1.5 cursor-pointer rounded-full transition-all", i === current ? "w-6 bg-white" : "w-1.5 bg-white/45 hover:bg-white/70")}
              />
            ))}
          </div>
          <div className="pointer-events-auto flex gap-1.5">
            <button type="button" onClick={() => go(-1)} aria-label={t.calendar.prev} className="flex size-9 cursor-pointer items-center justify-center rounded-full bg-white/15 backdrop-blur hover:bg-white/25">
              <ChevronLeft className="size-4" />
            </button>
            <button
              type="button"
              onClick={() => setPlaying((p) => !p)}
              aria-label={playing ? t.showcase.pause : t.showcase.play}
              className="flex size-9 cursor-pointer items-center justify-center rounded-full bg-white/15 backdrop-blur hover:bg-white/25"
            >
              {playing ? <Pause className="size-4" /> : <Play className="size-4" />}
            </button>
            <button type="button" onClick={() => go(1)} aria-label={t.calendar.next} className="flex size-9 cursor-pointer items-center justify-center rounded-full bg-white/15 backdrop-blur hover:bg-white/25">
              <ChevronRight className="size-4" />
            </button>
          </div>
        </div>
      </div>
    </section>
  );
}
