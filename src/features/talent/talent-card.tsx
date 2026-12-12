import Link from "next/link";
import { MapPin, Sprout, Star } from "lucide-react";
import type { TalentCardData } from "@/server/services/talent-queries";
import { formatMoney } from "@/lib/format";
import { plural, t } from "@/lib/i18n";
import { cn } from "@/lib/utils";
import { Avatar, Badge } from "@/components/ui/primitives";
import { MediaImage } from "@/components/shared";
import { FavoriteButton } from "@/features/social/toggle-buttons";

export function TalentCard({
  talent,
  favorited,
  match,
  className,
}: {
  talent: TalentCardData;
  favorited?: boolean;
  match?: { score: number; reasons: string[] };
  className?: string;
}) {
  return (
    <article className={cn("group relative flex flex-col overflow-hidden rounded-card border border-line bg-surface shadow-card transition-shadow hover:shadow-lift", className)}>
      <Link href={`/talent/${talent.slug}`} className="absolute inset-0 z-10" aria-label={`${t.common.viewProfile}: ${talent.displayName}`} />
      <div className="relative">
        <MediaImage src={talent.coverUrl} alt={talent.displayName} aspect="aspect-[4/3]" imgClassName="transition-transform duration-500 group-hover:scale-[1.03]" />
        <div className="absolute top-3 left-3 flex gap-1.5">
          {talent.primaryCategory && <Badge tone="dark">{talent.primaryCategory}</Badge>}
        </div>
        <div className="absolute top-3 right-3 z-20">
          <FavoriteButton id={talent.id} initial={favorited} variant="overlay" />
        </div>
      </div>
      <div className="flex flex-1 flex-col p-4">
        <div className="flex items-center gap-3">
          <Avatar src={talent.avatarUrl} name={talent.displayName} size="md" className="-mt-9 ring-4 ring-surface" />
          <div className="min-w-0">
            <h3 className="truncate font-bold text-ink">{talent.displayName}</h3>
            {talent.city && (
              <p className="flex items-center gap-1 truncate text-xs text-ink-muted">
                <MapPin className="size-3" aria-hidden /> {talent.city}
              </p>
            )}
          </div>
        </div>
        {talent.headline && <p className="mt-3 line-clamp-2 text-sm text-ink-soft">{talent.headline}</p>}
        {talent.rating && (
          <p className="mt-2 flex items-center gap-1 text-xs font-semibold text-ink-soft">
            <Star className="size-3.5 fill-amber-400 text-amber-400" aria-hidden /> {talent.rating.average.toFixed(1)}{" "}
            <span className="font-normal text-ink-muted">({plural(talent.rating.count, t.reviews.count)})</span>
          </p>
        )}
        {match && (
          <div className="mt-3 rounded-xl bg-brand-50 px-3 py-2">
            <p className="text-xs font-bold text-brand-700">
              {t.aiSearch.matchLabel}: {match.score}%
            </p>
            <ul className="mt-1 space-y-0.5 text-xs text-brand-900/80">
              {match.reasons.slice(0, 3).map((r) => (
                <li key={r}>• {r}</li>
              ))}
            </ul>
          </div>
        )}
        <div className="mt-3 flex flex-wrap gap-1.5">
          {talent.emerging && (
            <Badge tone="coral">
              <Sprout aria-hidden /> {t.talent.emergingBadge}
            </Badge>
          )}
          {talent.tags.map((tag) => (
            <Badge key={tag} tone="neutral">
              {tag}
            </Badge>
          ))}
        </div>
        <div className="mt-auto flex items-center justify-between pt-4 text-sm">
          <span className="text-ink-muted">
            {talent.startingPriceMinor != null ? (
              <>
                {t.talent.startingAt} <span className="font-bold text-ink">{formatMoney(talent.startingPriceMinor, talent.currency)}</span>
              </>
            ) : (
              t.common.priceOnRequest
            )}
          </span>
          <span className="text-xs font-semibold text-brand-700 group-hover:underline">{t.common.viewProfile} →</span>
        </div>
      </div>
    </article>
  );
}

export function TalentGrid({ children, withSidebar }: { children: React.ReactNode; withSidebar?: boolean }) {
  return (
    <div className={cn("grid gap-5 sm:grid-cols-2", withSidebar ? "xl:grid-cols-3" : "lg:grid-cols-3 xl:grid-cols-4")}>{children}</div>
  );
}
