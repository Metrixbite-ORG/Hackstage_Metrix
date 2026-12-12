import Link from "next/link";
import { notFound } from "next/navigation";
import { CalendarDays, MapPin, Wallet } from "lucide-react";
import { requireUser } from "@/lib/auth/session";
import { db } from "@/lib/db";
import { fmt, labels, t } from "@/lib/i18n";
import { formatDate, formatMoney, formatRelative, toMajor } from "@/lib/format";
import { bookingRole } from "@/server/services/bookings";
import { availabilityConflict } from "@/server/services/availability";
import { computeCommission } from "@/server/services/booking-rules";
import { DEFAULT_TALENT_COMMISSION_RATE } from "@/config/plans";
import { DemoBadge, Notice, PageHeader } from "@/components/shared";
import { StatusBadge } from "@/components/shared/status-badge";
import { Avatar, Badge, Card } from "@/components/ui/primitives";
import { BookingActions } from "@/features/bookings/booking-actions";
import { ContactButton } from "@/features/messages/contact-button";
import { ReviewForm, Stars } from "@/features/reviews/review-form";

export default async function BookingDetailPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const user = await requireUser(`/app/bookings/${id}`);
  const booking = await db.booking.findUnique({
    where: { id },
    include: {
      talentProfile: { select: { userId: true, displayName: true, avatarUrl: true, slug: true } },
      client: { select: { name: true, image: true } },
      organization: { select: { name: true, logoUrl: true } },
      service: { select: { id: true, title: true } },
      offers: { orderBy: { createdAt: "desc" }, include: { createdBy: { select: { name: true } } } },
      payments: { orderBy: { createdAt: "desc" } },
      review: true,
    },
  });
  if (!booking) notFound();
  // Only participants (client side incl. org members, or the talent) may view a booking.
  const role = await bookingRole(user.id, booking);
  if (!role) notFound();

  const conflict = ["REQUESTED", "NEGOTIATING", "AWAITING_CONFIRMATION"].includes(booking.status)
    ? await availabilityConflict(booking.talentProfileId, booking.eventDate, booking.id)
    : null;
  const pendingOffer = booking.offers.find((o) => o.status === "PENDING");
  const acceptedOffer = booking.offers.find((o) => o.status === "ACCEPTED");
  const shownOffer = pendingOffer ?? acceptedOffer;
  const commission = shownOffer ? computeCommission(shownOffer.priceMinor, DEFAULT_TALENT_COMMISSION_RATE) : null;
  const clientName = booking.organization?.name ?? booking.client.name;

  return (
    <div className="space-y-6">
      <PageHeader
        title={`${t.bookings.title}: ${role === "client" ? booking.talentProfile.displayName : clientName}`}
        subtitle={`${t.bookings.requestedOn} ${formatRelative(booking.createdAt)}`}
        eyebrow={
          <div className="flex gap-2">
            <StatusBadge kind="booking" status={booking.status} />
            {booking.isDemo && <DemoBadge />}
          </div>
        }
      />
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-[1fr_340px]">
        <div className="space-y-6">
          <Card className="space-y-4 p-6">
            <div className="grid gap-4 sm:grid-cols-2">
              <div className="flex items-center gap-3">
                <Avatar src={booking.talentProfile.avatarUrl} name={booking.talentProfile.displayName} />
                <div>
                  <p className="text-xs text-ink-muted">{t.bookings.artist}</p>
                  <Link href={`/talent/${booking.talentProfile.slug}`} className="font-bold hover:text-brand-700">
                    {booking.talentProfile.displayName}
                  </Link>
                </div>
              </div>
              <div className="flex items-center gap-3">
                <Avatar src={booking.organization?.logoUrl ?? booking.client.image} name={clientName} />
                <div>
                  <p className="text-xs text-ink-muted">{t.bookings.client}</p>
                  <p className="font-bold">{clientName}</p>
                </div>
              </div>
            </div>
            <div className="flex flex-wrap gap-x-6 gap-y-2 border-t border-line pt-4 text-sm text-ink-soft">
              {booking.service && <span className="font-semibold">{booking.service.title}</span>}
              <span className="flex items-center gap-1.5">
                <CalendarDays className="size-4 text-ink-faint" /> {formatDate(booking.eventDate)}
              </span>
              {booking.city && (
                <span className="flex items-center gap-1.5">
                  <MapPin className="size-4 text-ink-faint" /> {booking.city}
                </span>
              )}
              {booking.budgetMinor != null && (
                <span className="flex items-center gap-1.5">
                  <Wallet className="size-4 text-ink-faint" /> {formatMoney(booking.budgetMinor, booking.currency)}
                </span>
              )}
            </div>
            <div>
              <p className="mb-1 text-sm font-bold">{t.bookings.requirements}</p>
              <p className="text-sm leading-relaxed whitespace-pre-line text-ink-soft">{booking.requirements}</p>
            </div>
          </Card>

          {booking.offers.length > 0 && (
            <Card className="p-6">
              <p className="mb-3 font-bold">{t.bookings.latestOffer}</p>
              <ol className="space-y-3">
                {booking.offers.map((o) => (
                  <li key={o.id} className="flex items-start justify-between gap-4 rounded-xl border border-line p-3">
                    <div>
                      <p className="text-lg font-extrabold">{formatMoney(o.priceMinor, o.currency)}</p>
                      {o.message && <p className="mt-1 text-sm text-ink-soft">{o.message}</p>}
                      <p className="mt-1 text-xs text-ink-faint">
                        {o.createdBy.name} · {formatRelative(o.createdAt)}
                      </p>
                    </div>
                    <StatusBadge kind="offer" status={o.status} />
                  </li>
                ))}
              </ol>
              {commission && role === "talent" && (
                <p className="mt-3 text-xs text-ink-muted">
                  {fmt(t.bookings.commissionNote, {
                    rate: Math.round(commission.rate * 100),
                    amount: formatMoney(commission.feeMinor),
                    net: formatMoney(commission.netMinor),
                  })}
                </p>
              )}
            </Card>
          )}
        </div>
        <div className="space-y-4">
          <BookingActions
            bookingId={booking.id}
            role={role}
            status={booking.status}
            hasPendingOffer={!!pendingOffer}
            budgetRon={toMajor(booking.budgetMinor) ?? null}
          />
          <ContactButton userId={role === "client" ? booking.talentProfile.userId : booking.clientId} bookingId={booking.id} signedIn loginNext="" />
          {conflict && <Notice tone="warning">{t.availability.conflictWarning}</Notice>}
          {booking.status === "AWAITING_PAYMENT" && <Notice tone="info">{t.payments.awaiting}</Notice>}
          {booking.payments.map((p) => (
            <Card key={p.id} className="space-y-2 p-5 text-sm">
              <div className="flex items-center justify-between">
                <p className="font-bold">{t.payments.title}</p>
                {p.isSimulated && <Badge tone="warning">{t.payments.simulated}</Badge>}
              </div>
              <p className="flex justify-between"><span className="text-ink-muted">{t.payments.amount}</span> <span className="font-semibold">{formatMoney(p.amountMinor, p.currency)}</span></p>
              <p className="flex justify-between"><span className="text-ink-muted">{fmt(t.payments.commission, { rate: Math.round(p.commissionRate * 100) })}</span> <span>{formatMoney(p.commissionMinor, p.currency)}</span></p>
              <p className="flex justify-between"><span className="text-ink-muted">{t.payments.payout}</span> <span className="font-semibold">{formatMoney(p.payoutMinor, p.currency)}</span></p>
              <p className="text-xs text-ink-faint">{t.payments.earningsHint}</p>
            </Card>
          ))}
          {booking.review ? (
            <Card className="space-y-2 p-5">
              <p className="font-bold">{t.reviews.verified}</p>
              <Stars value={booking.review.rating} size="md" />
              <p className="text-sm text-ink-soft">{booking.review.body}</p>
            </Card>
          ) : (
            booking.status === "COMPLETED" && role === "client" && <ReviewForm bookingId={booking.id} />
          )}
          {booking.payments.length === 0 && <Notice tone="neutral">{t.bookings.paymentNote}</Notice>}
          <p className="text-xs text-ink-faint">
            {t.common.status}: {labels.bookingStatus[booking.status]}
          </p>
        </div>
      </div>
    </div>
  );
}
