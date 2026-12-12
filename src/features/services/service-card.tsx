import Link from "next/link";
import { Globe2 } from "lucide-react";
import type { PricingType } from "@/generated/prisma/enums";
import type { ServiceCardRow } from "@/server/services/content-queries";
import { formatMoney } from "@/lib/format";
import { labels, t } from "@/lib/i18n";
import { Avatar, Badge } from "@/components/ui/primitives";
import { MediaImage } from "@/components/shared";
import { FavoriteButton } from "@/features/social/toggle-buttons";

export function formatServicePrice(pricingType: PricingType, minor: number | null, currency: string) {
  if (pricingType === "CUSTOM_QUOTE" || minor == null) return t.common.priceOnRequest;
  const amount = formatMoney(minor, currency);
  switch (pricingType) {
    case "HOURLY":
      return `${amount}${t.common.perHour}`;
    case "PER_EVENT":
      return `${amount}${t.common.perEvent}`;
    case "STARTING_AT":
      return `${t.common.from} ${amount}`;
    default:
      return amount;
  }
}

export function ServiceCard({ service, favorited }: { service: ServiceCardRow; favorited?: boolean }) {
  return (
    <article className="group relative flex flex-col overflow-hidden rounded-card border border-line bg-surface shadow-card transition-shadow hover:shadow-lift">
      <Link href={`/services/${service.id}`} className="absolute inset-0 z-10" aria-label={service.title} />
      <div className="relative">
        <MediaImage src={service.coverUrl} alt={service.title} aspect="aspect-[16/10]" />
        <div className="absolute top-3 right-3 z-20">
          <FavoriteButton id={service.id} kind="service" initial={favorited} variant="overlay" />
        </div>
        {service.category && (
          <Badge tone="dark" className="absolute top-3 left-3">
            {service.category.name}
          </Badge>
        )}
      </div>
      <div className="flex flex-1 flex-col p-4">
        <div className="flex items-center gap-2">
          <Avatar src={service.talentProfile.avatarUrl} name={service.talentProfile.displayName} size="xs" />
          <span className="truncate text-xs font-semibold text-ink-muted">{service.talentProfile.displayName}</span>
        </div>
        <h3 className="mt-2 line-clamp-2 font-bold text-ink">{service.title}</h3>
        <div className="mt-auto flex flex-col gap-2 pt-4">
          <span className="text-sm font-bold whitespace-nowrap text-ink">{formatServicePrice(service.pricingType, service.basePriceMinor, service.currency)}</span>
          <span className="flex flex-wrap items-center gap-1.5">
            {service.remoteAvailable && (
              <Badge tone="info">
                <Globe2 aria-hidden /> {labels.workMode.REMOTE}
              </Badge>
            )}
            <Badge tone="outline">{labels.pricingType[service.pricingType]}</Badge>
          </span>
        </div>
      </div>
    </article>
  );
}
