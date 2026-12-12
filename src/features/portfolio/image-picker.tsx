"use client";
import { t } from "@/lib/i18n";
import { cn } from "@/lib/utils";

export type PickerImage = { id: string; url: string; title: string | null };

/** Horizontal radio-group of the user's own images (avatar, cover, service gallery). */
export function ImagePicker({
  images,
  value,
  onChange,
  current,
  label,
}: {
  images: PickerImage[];
  value: string | null;
  onChange: (id: string) => void;
  current?: string | null;
  label: string;
}) {
  if (!images.length) return <p className="text-xs text-ink-muted">{t.portfolio.empty}</p>;
  return (
    <div role="radiogroup" aria-label={label} className="flex gap-2 overflow-x-auto p-1 pb-2">
      {images.map((img) => {
        const active = value ? value === img.id : current === img.url;
        return (
          <button
            key={img.id}
            type="button"
            role="radio"
            aria-checked={active}
            aria-label={img.title ?? label}
            onClick={() => onChange(img.id)}
            className={cn("relative size-16 shrink-0 cursor-pointer overflow-hidden rounded-lg ring-2 ring-offset-2", active ? "ring-brand-500" : "ring-transparent")}
          >
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={img.url} alt="" className="size-full object-cover" />
          </button>
        );
      })}
    </div>
  );
}
