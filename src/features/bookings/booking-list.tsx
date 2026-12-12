import Link from "next/link";
import { CalendarCheck } from "lucide-react";
import type { Prisma } from "@/generated/prisma/client";
import { db } from "@/lib/db";
import { formatDate, formatMoney } from "@/lib/format";
import { EmptyState } from "@/components/shared";
import { StatusBadge } from "@/components/shared/status-badge";
import { Avatar, Card } from "@/components/ui/primitives";

/** Server-rendered booking list. `perspective` decides whose name is shown as the counterpart. */
export async function BookingList({ where, perspective, emptyText }: { where: Prisma.BookingWhereInput; perspective: "client" | "talent"; emptyText: string }) {
  const bookings = await db.booking.findMany({
    where,
    orderBy: { updatedAt: "desc" },
    take: 100,
    include: {
      talentProfile: { select: { displayName: true, avatarUrl: true } },
      client: { select: { name: true, image: true } },
      organization: { select: { name: true, logoUrl: true } },
      service: { select: { title: true } },
      offers: { where: { status: { in: ["PENDING", "ACCEPTED"] } }, orderBy: { createdAt: "desc" }, take: 1 },
    },
  });
  if (!bookings.length) return <EmptyState icon={CalendarCheck} title={emptyText} />;
  return (
    <div className="space-y-3">
      {bookings.map((b) => {
        const name = perspective === "client" ? b.talentProfile.displayName : (b.organization?.name ?? b.client.name);
        const avatar = perspective === "client" ? b.talentProfile.avatarUrl : (b.organization?.logoUrl ?? b.client.image);
        const offer = b.offers[0];
        return (
          <Link key={b.id} href={`/app/bookings/${b.id}`} className="block">
            <Card className="flex items-center gap-4 p-4 transition-shadow hover:shadow-lift">
              <Avatar src={avatar} name={name} size="md" />
              <div className="min-w-0 flex-1">
                <p className="truncate font-bold">{name}</p>
                <p className="truncate text-sm text-ink-muted">
                  {b.service?.title ?? b.requirements.slice(0, 80)} · {formatDate(b.eventDate ?? b.createdAt)}
                </p>
              </div>
              <div className="flex flex-col items-end gap-1">
                <StatusBadge kind="booking" status={b.status} />
                {offer ? (
                  <span className="text-sm font-bold">{formatMoney(offer.priceMinor, offer.currency)}</span>
                ) : b.budgetMinor ? (
                  <span className="text-xs text-ink-muted">{formatMoney(b.budgetMinor, b.currency)}</span>
                ) : null}
              </div>
            </Card>
          </Link>
        );
      })}
    </div>
  );
}
