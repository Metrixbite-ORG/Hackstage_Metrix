import "server-only";
import { db } from "@/lib/db";

/** Bucharest calendar day bounds for a stored event date (dates are stored at 12:00 UTC). */
function dayBounds(date: Date) {
  const start = new Date(date);
  start.setUTCHours(0, 0, 0, 0);
  const end = new Date(start.getTime() + 86400000 - 1);
  return { start, end };
}

/**
 * Checks a date against the artist's unavailable periods and already confirmed bookings.
 * Returns null when no conflict is known (which is not the same as guaranteed availability).
 */
export async function availabilityConflict(talentProfileId: string, date: Date | null, excludeBookingId?: string) {
  if (!date) return null;
  const { start, end } = dayBounds(date);
  const [blocked, booked] = await Promise.all([
    db.availabilityPeriod.findFirst({ where: { talentProfileId, startDate: { lte: end }, endDate: { gte: start } } }),
    db.booking.findFirst({
      where: {
        talentProfileId,
        status: { in: ["CONFIRMED", "AWAITING_PAYMENT", "IN_PROGRESS"] },
        eventDate: { gte: start, lte: end },
        ...(excludeBookingId ? { id: { not: excludeBookingId } } : {}),
      },
    }),
  ]);
  if (blocked) return "unavailable" as const;
  if (booked) return "booked" as const;
  return null;
}
/**
 * Artists (by talent profile id) who are not available in [start, end]: a blocked calendar period
 * overlaps, or a confirmed collaboration falls inside the range. Used to rank, never to hide people silently.
 */
export async function unavailableTalentIds(ids: string[], start: Date, end: Date): Promise<Set<string>> {
  if (!ids.length) return new Set();
  const [blocks, bookings] = await Promise.all([
    db.availabilityPeriod.findMany({ where: { talentProfileId: { in: ids }, startDate: { lte: end }, endDate: { gte: start } }, select: { talentProfileId: true } }),
    db.booking.findMany({
      where: { talentProfileId: { in: ids }, status: { in: ["CONFIRMED", "AWAITING_PAYMENT", "IN_PROGRESS"] }, eventDate: { gte: start, lte: end } },
      select: { talentProfileId: true },
    }),
  ]);
  return new Set([...blocks, ...bookings].map((r) => r.talentProfileId));
}
