"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { requireUser } from "@/lib/auth/session";
import { runAction, ok, type ActionResult } from "@/lib/actions";
import { t } from "@/lib/i18n";
import { toMinor } from "@/lib/format";
import { changeBookingStatus, createBookingRequest, proposeOffer, respondToOffer } from "@/server/services/bookings";

const requestSchema = z.object({
  talentProfileId: z.string().min(1),
  serviceId: z.string().optional(),
  organizationId: z.string().optional(),
  applicationId: z.string().optional(),
  eventDate: z.string().optional(),
  city: z.string().trim().max(120).optional(),
  requirements: z.string().trim().min(15, t.validation.minLength).max(3000, t.validation.maxLength),
  budgetRon: z.coerce.number().positive(t.validation.positiveNumber).max(10_000_000).optional().or(z.literal("").transform(() => undefined)),
});

export async function requestBooking(input: z.input<typeof requestSchema>): Promise<ActionResult<{ id: string }>> {
  return runAction(async () => {
    const user = await requireUser();
    const data = requestSchema.parse(input);
    const booking = await createBookingRequest(user.id, {
      talentProfileId: data.talentProfileId,
      serviceId: data.serviceId || null,
      organizationId: data.organizationId || null,
      applicationId: data.applicationId || null,
      eventDate: data.eventDate ? new Date(`${data.eventDate}T12:00:00Z`) : null,
      city: data.city || null,
      requirements: data.requirements,
      budgetMinor: data.budgetRon ? toMinor(data.budgetRon) : null,
    });
    revalidatePath("/app/bookings");
    return ok({ id: booking.id }, t.bookings.sent);
  });
}

export async function sendOffer(input: { bookingId: string; priceRon: number; message?: string }): Promise<ActionResult> {
  return runAction(async () => {
    const user = await requireUser();
    const data = z
      .object({ bookingId: z.string().min(1), priceRon: z.coerce.number().positive(t.validation.positiveNumber).max(10_000_000), message: z.string().max(2000).optional() })
      .parse(input);
    await proposeOffer(user.id, data.bookingId, toMinor(data.priceRon), data.message);
    revalidatePath("/app", "layout");
    return ok(undefined, t.bookings.offerSent);
  });
}

export async function answerOffer(bookingId: string, decision: "accept" | "decline"): Promise<ActionResult> {
  return runAction(async () => {
    const user = await requireUser();
    await respondToOffer(user.id, z.string().min(1).parse(bookingId), z.enum(["accept", "decline"]).parse(decision));
    revalidatePath("/app", "layout");
    return ok(undefined, decision === "accept" ? t.bookings.offerAccepted : t.bookings.updated);
  });
}

export async function updateBookingStatus(bookingId: string, to: "DECLINED" | "CANCELLED" | "COMPLETED"): Promise<ActionResult> {
  return runAction(async () => {
    const user = await requireUser();
    await changeBookingStatus(user.id, z.string().min(1).parse(bookingId), z.enum(["DECLINED", "CANCELLED", "COMPLETED"]).parse(to));
    revalidatePath("/app", "layout");
    return ok(undefined, t.bookings.updated);
  });
}
