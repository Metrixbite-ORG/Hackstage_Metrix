import "server-only";
import type { BookingStatus } from "@/generated/prisma/enums";
import { db } from "@/lib/db";
import { env } from "@/lib/env";
import { UserFacingError } from "@/lib/actions";
import { formatMoney } from "@/lib/format";
import { labels, t } from "@/lib/i18n";
import { ForbiddenError, NotFoundError, assertOrgPermission, getMembership, roleAllows } from "@/server/permissions";
import { actorAllowed, canTransition, type BookingRole } from "./booking-rules";
import { notify } from "./notifications";
import { availabilityConflict } from "./availability";

export type CreateBookingInput = {
  talentProfileId: string;
  serviceId?: string | null;
  organizationId?: string | null;
  applicationId?: string | null;
  eventDate?: Date | null;
  city?: string | null;
  requirements: string;
  budgetMinor?: number | null;
};

export async function createBookingRequest(userId: string, input: CreateBookingInput) {
  const talent = await db.talentProfile.findUnique({ where: { id: input.talentProfileId }, select: { id: true, userId: true, displayName: true, isPublished: true } });
  if (!talent) throw new NotFoundError();
  if (talent.userId === userId) throw new UserFacingError(t.bookings.ownProfile);
  if (input.organizationId) await assertOrgPermission(userId, input.organizationId, "manageBookings");
  if (input.serviceId) {
    const service = await db.service.findFirst({ where: { id: input.serviceId, talentProfileId: talent.id, status: "PUBLISHED" } });
    if (!service) throw new NotFoundError();
  }
  if (input.applicationId) {
    const app = await db.application.findFirst({ where: { id: input.applicationId, talentProfileId: talent.id } });
    if (!app) throw new NotFoundError();
  }
  const booking = await db.booking.create({
    data: {
      clientId: userId,
      talentProfileId: talent.id,
      serviceId: input.serviceId ?? null,
      organizationId: input.organizationId ?? null,
      applicationId: input.applicationId ?? null,
      eventDate: input.eventDate ?? null,
      city: input.city ?? null,
      requirements: input.requirements,
      budgetMinor: input.budgetMinor ?? null,
    },
  });
  await notify(talent.userId, {
    type: "booking.requested",
    title: "Ai primit o cerere de colaborare nouă",
    body: input.requirements.slice(0, 140),
    link: "/app/talent/bookings",
    dedupeKey: `booking.requested:${booking.id}`,
  });
  return booking;
}

/** Resolves the caller's role on a booking; organization members act on the client side. */
export async function bookingRole(userId: string, booking: { clientId: string; organizationId: string | null; talentProfile: { userId: string } }): Promise<BookingRole | null> {
  if (booking.talentProfile.userId === userId) return "talent";
  if (booking.clientId === userId) return "client";
  if (booking.organizationId) {
    const m = await getMembership(userId, booking.organizationId);
    if (m && roleAllows(m.role, "manageBookings")) return "client";
  }
  return null;
}

async function loadForUpdate(bookingId: string, userId: string) {
  const booking = await db.booking.findUnique({
    where: { id: bookingId },
    include: { talentProfile: { select: { userId: true, displayName: true } }, offers: { orderBy: { createdAt: "desc" } } },
  });
  if (!booking) throw new NotFoundError();
  const role = await bookingRole(userId, booking);
  if (!role) throw new ForbiddenError();
  return { booking, role };
}

function assertTransition(role: BookingRole, from: BookingStatus, to: BookingStatus) {
  if (!canTransition(from, to) || !actorAllowed(role, to)) throw new UserFacingError(t.common.forbidden);
}

/** Talent proposes terms (or accepts the client's stated budget, which becomes the offer price). */
export async function proposeOffer(userId: string, bookingId: string, priceMinor: number, message?: string | null) {
  const { booking, role } = await loadForUpdate(bookingId, userId);
  if (role !== "talent") throw new ForbiddenError();
  assertTransition(role, booking.status, "AWAITING_CONFIRMATION");
  if (!Number.isInteger(priceMinor) || priceMinor <= 0) throw new UserFacingError(t.validation.positiveNumber);
  await db.$transaction(async (tx) => {
    // Optimistic guard: status must not have changed since we read it.
    const updated = await tx.booking.updateMany({
      where: { id: booking.id, status: booking.status },
      data: { status: "AWAITING_CONFIRMATION" },
    });
    if (updated.count !== 1) throw new UserFacingError(t.common.error);
    await tx.offer.updateMany({ where: { bookingId: booking.id, status: "PENDING" }, data: { status: "SUPERSEDED" } });
    await tx.offer.create({ data: { bookingId: booking.id, createdById: userId, priceMinor, currency: booking.currency, message: message || null } });
  });
  await notify(booking.clientId, {
    type: "offer.received",
    title: `${booking.talentProfile.displayName} ți-a trimis o ofertă`,
    body: formatMoney(priceMinor, booking.currency),
    link: `/app/bookings/${booking.id}`,
  });
}

export async function respondToOffer(userId: string, bookingId: string, decision: "accept" | "decline") {
  const { booking, role } = await loadForUpdate(bookingId, userId);
  if (role !== "client") throw new ForbiddenError();
  const offer = booking.offers.find((o) => o.status === "PENDING");
  if (!offer) throw new UserFacingError(t.common.error);
  // With payments enabled (demo mode) acceptance moves to the payment step; otherwise it confirms.
  const target: BookingStatus = decision === "accept" ? (env.PAYMENTS_MODE === "demo" ? "AWAITING_PAYMENT" : "CONFIRMED") : "NEGOTIATING";
  // Re-check availability right before confirming (unavailable periods + other confirmed bookings).
  if (decision === "accept" && (await availabilityConflict(booking.talentProfileId, booking.eventDate, booking.id))) {
    throw new UserFacingError(t.availability.conflict);
  }
  assertTransition(role, booking.status, target);
  await db.$transaction(async (tx) => {
    // Conditional updates make double-submits harmless (idempotent confirmation).
    const o = await tx.offer.updateMany({ where: { id: offer.id, status: "PENDING" }, data: { status: decision === "accept" ? "ACCEPTED" : "DECLINED" } });
    if (o.count !== 1) throw new UserFacingError(t.common.error);
    await tx.booking.update({ where: { id: booking.id }, data: { status: target } });
  });
  await notify(booking.talentProfile.userId, {
    type: "offer.responded",
    title: decision === "accept" ? "Oferta ta a fost acceptată" : "Oferta ta a fost refuzată",
    body: `${labels.bookingStatus[target]} · ${formatMoney(offer.priceMinor, offer.currency)}`,
    link: `/app/bookings/${booking.id}`,
  });
}

export async function changeBookingStatus(userId: string, bookingId: string, to: "DECLINED" | "CANCELLED" | "COMPLETED") {
  const { booking, role } = await loadForUpdate(bookingId, userId);
  assertTransition(role, booking.status, to);
  const updated = await db.booking.updateMany({ where: { id: booking.id, status: booking.status }, data: { status: to } });
  if (updated.count !== 1) throw new UserFacingError(t.common.error);
  const otherUserId = role === "talent" ? booking.clientId : booking.talentProfile.userId;
  await notify(otherUserId, {
    type: "booking.updated",
    title: `Rezervare: ${labels.bookingStatus[to]}`,
    link: role === "talent" ? `/app/bookings/${booking.id}` : "/app/talent/bookings",
  });
}
