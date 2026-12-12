import "server-only";
import { db } from "@/lib/db";
import { UserFacingError } from "@/lib/actions";
import { t } from "@/lib/i18n";
import { ForbiddenError, NotFoundError } from "@/server/permissions";
import { bookingRole } from "./bookings";
import { notify } from "./notifications";

/** Verified review: only the client side of a COMPLETED booking, once per booking, never self-review. */
export async function createReview(userId: string, bookingId: string, rating: number, body: string) {
  const booking = await db.booking.findUnique({
    where: { id: bookingId },
    include: { talentProfile: { select: { id: true, userId: true } }, review: { select: { id: true } } },
  });
  if (!booking) throw new NotFoundError();
  if ((await bookingRole(userId, booking)) !== "client" || booking.talentProfile.userId === userId) throw new ForbiddenError();
  if (booking.status !== "COMPLETED") throw new UserFacingError(t.reviews.onlyCompleted);
  if (booking.review) throw new UserFacingError(t.reviews.alreadyReviewed);
  const review = await db.review.create({
    data: { bookingId, authorId: userId, talentProfileId: booking.talentProfile.id, rating, body },
  });
  await notify(booking.talentProfile.userId, {
    type: "review.new",
    title: t.reviews.notifyTitle,
    body: `${"★".repeat(rating)} ${body.slice(0, 100)}`,
    link: `/app/bookings/${bookingId}`,
    dedupeKey: `review:${review.id}`,
  });
  return review;
}

export async function ratingSummary(talentProfileId: string) {
  const agg = await db.review.aggregate({ where: { talentProfileId }, _avg: { rating: true }, _count: true });
  return { average: agg._avg.rating, count: agg._count };
}
