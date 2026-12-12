import Link from "next/link";
import { Pencil, Plus, Store } from "lucide-react";
import { requireTalent } from "@/lib/auth/talent";
import { db } from "@/lib/db";
import { labels, t } from "@/lib/i18n";
import { EmptyState, MediaImage, PageHeader } from "@/components/shared";
import { StatusBadge } from "@/components/shared/status-badge";
import { Badge, Card } from "@/components/ui/primitives";
import { Button } from "@/components/ui/button";
import { formatServicePrice } from "@/features/services/service-card";
import { DeleteServiceButton } from "@/features/services/delete-service-button";

export default async function TalentServicesPage() {
  const { profile } = await requireTalent("/app/talent/services");
  const services = await db.service.findMany({
    where: { talentProfileId: profile.id },
    orderBy: { createdAt: "desc" },
    include: { category: true, _count: { select: { bookings: true } } },
  });
  return (
    <div>
      <PageHeader
        title={t.services.title}
        subtitle={t.services.subtitle}
        actions={
          <Button asChild>
            <Link href="/app/talent/services/new">
              <Plus /> {t.services.new}
            </Link>
          </Button>
        }
      />
      {services.length ? (
        <div className="space-y-3">
          {services.map((s) => (
            <Card key={s.id} className="flex flex-col gap-4 p-4 sm:flex-row sm:items-center">
              <MediaImage src={s.coverUrl} alt={s.title} aspect="aspect-[4/3]" className="w-full shrink-0 rounded-xl sm:w-32" />
              <div className="min-w-0 flex-1">
                <div className="flex flex-wrap items-center gap-2">
                  <StatusBadge kind="publish" status={s.status} />
                  {s.category && <Badge>{s.category.name}</Badge>}
                  <Badge tone="outline">{labels.pricingType[s.pricingType]}</Badge>
                </div>
                <p className="mt-1.5 truncate font-bold">{s.title}</p>
                <p className="text-sm text-ink-muted">{formatServicePrice(s.pricingType, s.basePriceMinor, s.currency)}</p>
              </div>
              <div className="flex gap-2">
                {s.status === "PUBLISHED" && (
                  <Button asChild size="sm" variant="ghost">
                    <Link href={`/services/${s.id}`}>{t.common.view}</Link>
                  </Button>
                )}
                <Button asChild size="sm" variant="secondary">
                  <Link href={`/app/talent/services/${s.id}`}>
                    <Pencil /> {t.common.edit}
                  </Link>
                </Button>
                <DeleteServiceButton id={s.id} />
              </div>
            </Card>
          ))}
        </div>
      ) : (
        <EmptyState
          icon={Store}
          title={t.services.empty}
          action={
            <Button asChild>
              <Link href="/app/talent/services/new">{t.services.new}</Link>
            </Button>
          }
        />
      )}
    </div>
  );
}
