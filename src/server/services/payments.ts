import "server-only";
import { db } from "@/lib/db";
import { env } from "@/lib/env";
import { UserFacingError } from "@/lib/actions";
import { formatMoney } from "@/lib/format";
import { t } from "@/lib/i18n";
import { ForbiddenError, NotFoundError } from "@/server/permissions";
import { DEFAULT_TALENT_COMMISSION_RATE } from "@/config/plans";
import { computeCommission } from "./booking-rules";
import { bookingRole } from "./bookings";
import { notify } from "./notifications";

/** Payment provider abstraction. Only the DEMO provider exists; Stripe test mode plugs in here later. */
export function paymentsEnabled() {
  return env.PAYMENTS_MODE === "demo";
}

/**
 * Completes a simulated payment for a booking awaiting payment. Idempotent: the idempotency
 * key is derived from the accepted offer, so repeated clicks never create duplicate payments.
 * Amounts always come from the database, never from the browser.
 */
export async function payBookingDemo(userId: string, bookingId: string) {
  if (!paymentsEnabled()) throw new UserFacingError(t.payments.disabled);
  const booking = await db.booking.findUnique({
    where: { id: bookingId },
    include: { talentProfile: { select: { userId: true } }, offers: { where: { status: "ACCEPTED" }, orderBy: { createdAt: "desc" }, take: 1 } },
  });
  if (!booking) throw new NotFoundError();
  const role = await bookingRole(userId, booking);
  if (role !== "client") throw new ForbiddenError();
  const offer = booking.offers[0];
  if (!offer) throw new UserFacingError(t.common.error);

  const idempotencyKey = `booking:${booking.id}:offer:${offer.id}`;
  const existing = await db.payment.findUnique({ where: { idempotencyKey } });
  if (existing?.status === "SUCCEEDED") return existing;
  if (booking.status !== "AWAITING_PAYMENT") throw new UserFacingError(t.common.forbidden);

  const fee = computeCommission(offer.priceMinor, DEFAULT_TALENT_COMMISSION_RATE);
  const payment = await db.$transaction(async (tx) => {
    const moved = await tx.booking.updateMany({ where: { id: booking.id, status: "AWAITING_PAYMENT" }, data: { status: "CONFIRMED" } });
    if (moved.count !== 1) throw new UserFacingError(t.common.error);
    return tx.payment.upsert({
      where: { idempotencyKey },
      update: { status: "SUCCEEDED" },
      create: {
        bookingId: booking.id,
        payerId: userId,
        provider: "DEMO",
        status: "SUCCEEDED",
        amountMinor: fee.grossMinor,
        currency: offer.currency,
        commissionRate: fee.rate,
        commissionMinor: fee.feeMinor,
        payoutMinor: fee.netMinor,
        idempotencyKey,
        isSimulated: true,
      },
    });
  });
  await notify(booking.talentProfile.userId, {
    type: "payment.succeeded",
    title: t.payments.notifyTitle,
    body: `${formatMoney(payment.amountMinor, payment.currency)} · ${t.payments.simulated}`,
    link: `/app/bookings/${booking.id}`,
    dedupeKey: `payment:${payment.id}`,
  });
  return payment;
}
