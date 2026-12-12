"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { requireUser } from "@/lib/auth/session";
import { runAction, ok, type ActionResult } from "@/lib/actions";
import { t } from "@/lib/i18n";
import { createReview } from "@/server/services/reviews";

const schema = z.object({
  bookingId: z.string().min(1),
  rating: z.coerce.number().int().min(1).max(5),
  body: z.string().trim().min(10, t.validation.minLength).max(2000, t.validation.maxLength),
});

export async function submitReview(input: z.input<typeof schema>): Promise<ActionResult> {
  return runAction(async () => {
    const user = await requireUser();
    const d = schema.parse(input);
    await createReview(user.id, d.bookingId, d.rating, d.body);
    revalidatePath(`/app/bookings/${d.bookingId}`);
    return ok(undefined, t.reviews.submitted);
  });
}
